import time
from pathlib import Path

from fastapi import APIRouter, HTTPException, UploadFile
from fastapi.responses import FileResponse

from backend.models.embedding import embedding_model
from backend.models.record import RemoveDocRequest, SaveDocRequest
from backend.RAG.chunking import split_chunks
from backend.store.vectors import vector_store
from backend.utils.constants import ALLOWED_FILE_TYPES, DOCS
from backend.utils.read_files import free_name

docsRoute = APIRouter()

MAX_BYTES = 1_000_000


def count_sections(text: str) -> int:
    return max(1, sum(1 for line in text.splitlines() if line.startswith("## ")))


def check_text(name: str, content: bytes) -> str:
    if len(content) > MAX_BYTES:
        raise HTTPException(status_code=413, detail=f"{name} is larger than 1 MB.")
    if not content.strip():
        raise HTTPException(status_code=400, detail=f"{name} is empty.")
    try:
        return content.decode("utf-8")
    except UnicodeDecodeError:
        raise HTTPException(status_code=422, detail=f"{name} looks corrupted: it isn't valid UTF-8 text.")


def index_file(path: Path) -> int:
    chunks = split_chunks(path.read_text(encoding="utf-8", errors="replace"))
    if not chunks:
        vector_store.remove(path.name)
        return 0
    vectors = embedding_model.embed_documents(chunks)
    vector_store.add(chunks, vectors, path.name)
    return len(chunks)


def find_document(name: str) -> Path:
    file = Path(DOCS) / Path(name).name
    if not file.is_file() or file.suffix.lower() not in ALLOWED_FILE_TYPES:
        raise HTTPException(status_code=404, detail=f"{name} doesn't exist.")
    return file


def document_files() -> list[Path]:
    folder = Path(DOCS)
    if not folder.exists():
        return []
    return sorted(
        path for path in folder.iterdir()
        if path.is_file() and path.suffix.lower() in ALLOWED_FILE_TYPES
    )


def document_info(path: Path) -> dict:
    stat = path.stat()
    return {
        "file": path.name,
        "bytes": stat.st_size,
        "sections": count_sections(path.read_text(encoding="utf-8", errors="replace")),
        "updated": int(stat.st_mtime * 1000),
        "indexed": vector_store.has(path.name),
    }


@docsRoute.post("/documents")
async def uploadDocument(files: list[UploadFile]):
    folder = Path(DOCS)
    folder.mkdir(parents=True, exist_ok=True)
    checked = []

    for file in files:
        if not file.filename:
            raise HTTPException(status_code=400, detail="File name is empty")
        if Path(file.filename).suffix.lower() not in ALLOWED_FILE_TYPES:
            raise HTTPException(status_code=415, detail=f"{file.filename}: only .txt and .md files are allowed.")
        content = await file.read(MAX_BYTES + 1)
        check_text(file.filename, content)
        checked.append((file.filename, content))

    saved = []
    for filename, content in checked:
        name = free_name(folder, filename)
        path = folder / name
        path.write_bytes(content)
        index_file(path)
        saved.append(name)

    return {
        "message": "files saved successfully",
        "uploaded": saved,
    }


@docsRoute.get("/documents")
def getDocuments():
    return {"documents": [document_info(path) for path in document_files()]}


@docsRoute.get("/documents/{name}")
def getDocument(name: str, download: bool = False):
    file = find_document(name)
    return FileResponse(
        file,
        media_type="text/plain; charset=utf-8",
        filename=file.name if download else None,
    )


@docsRoute.put("/documents/{name}")
def saveDocument(name: str, body: SaveDocRequest):
    file = find_document(name)
    check_text(file.name, body.content.encode("utf-8"))
    file.write_text(body.content, encoding="utf-8")
    index_file(file)
    return document_info(file)


@docsRoute.delete("/documents")
def deleteDocument(body: RemoveDocRequest):
    file = Path(DOCS) / Path(body.name).name

    if not file.is_file():
        raise HTTPException(status_code=404, detail=f"{body.name} doesn't exist.")

    file.unlink()
    vector_store.remove(file.name)
    return {"message": f"{file.name} deleted"}


@docsRoute.post("/reindex")
def reindex():
    started = time.perf_counter()
    paths = document_files()
    if not paths:
        raise HTTPException(status_code=409, detail="There are no documents to index.")

    on_disk = {path.name for path in paths}
    for source in vector_store.sources():
        if source not in on_disk:
            vector_store.remove(source)

    chunks = sum(index_file(path) for path in paths)
    return {
        "files": len(paths),
        "chunks": chunks,
        "seconds": round(time.perf_counter() - started, 2),
        "at": int(time.time() * 1000),
    }
