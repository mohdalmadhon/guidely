import re
import shutil
import time
from pathlib import Path

from fastapi import APIRouter, Depends, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse, PlainTextResponse

from backend.models.embedding import embedding_model
from backend.models.record import FolderRequest, RemoveDocRequest, SaveDocRequest
from backend.RAG.chunking import split_chunks
from backend.store.vectors import vector_store
from backend.utils.auth import require_admin
from backend.utils.constants import ALLOWED_FILE_TYPES, DOCS
from backend.utils.extract import ExtractError, document_text, is_pdf, pdf_text
from backend.utils.read_files import free_name

docsRoute = APIRouter()
adminRoute = APIRouter(dependencies=[Depends(require_admin)])

MAX_BYTES = 1_000_000
MAX_PDF_BYTES = 10_000_000
MAX_DEPTH = 6
FOLDER_NAME = re.compile(r"^[A-Za-z0-9][A-Za-z0-9 _().-]{0,59}$")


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


def check_pdf(name: str, content: bytes) -> str:
    if len(content) > MAX_PDF_BYTES:
        raise HTTPException(status_code=413, detail=f"{name} is larger than 10 MB.")
    try:
        text = pdf_text(content)
    except ExtractError as error:
        status = 500 if "pypdf" in str(error) else 422
        raise HTTPException(status_code=status, detail=f"{name}: {error}")
    if not text.strip():
        raise HTTPException(status_code=422, detail=f"{name} has no selectable text. It may be a scanned document.")
    return text


def docs_root() -> Path:
    root = Path(DOCS)
    root.mkdir(parents=True, exist_ok=True)
    return root.resolve()


def rel(path: Path) -> str:
    return path.resolve().relative_to(docs_root()).as_posix()


def clean_folder(folder: str) -> str:
    parts = [part.strip() for part in (folder or "").replace("\\", "/").split("/") if part.strip()]
    for part in parts:
        if part in (".", "..") or part.endswith(".") or not FOLDER_NAME.match(part):
            raise HTTPException(
                status_code=400,
                detail=f"\"{part}\" isn't a valid folder name. Use letters, numbers, spaces, dashes and underscores.",
            )
    if len(parts) > MAX_DEPTH:
        raise HTTPException(status_code=400, detail=f"Folders can be nested at most {MAX_DEPTH} levels deep.")
    return "/".join(parts)


def folder_path(folder: str) -> Path:
    clean = clean_folder(folder)
    path = docs_root() / clean if clean else docs_root()
    if not path.is_dir():
        raise HTTPException(status_code=404, detail=f"The folder {clean} doesn't exist.")
    return path


def index_file(path: Path) -> int:
    source = rel(path)
    chunks = split_chunks(document_text(path))
    if not chunks:
        vector_store.remove(source)
        return 0
    vectors = embedding_model.embed_documents(chunks)
    vector_store.add(chunks, vectors, source)
    return len(chunks)


def find_document(name: str) -> Path:
    parts = [part for part in (name or "").replace("\\", "/").split("/") if part]
    if not parts or any(part in (".", "..") for part in parts):
        raise HTTPException(status_code=404, detail=f"{name} doesn't exist.")
    path = docs_root().joinpath(*parts)
    if not path.is_file() or path.suffix.lower() not in ALLOWED_FILE_TYPES:
        raise HTTPException(status_code=404, detail=f"{name} doesn't exist.")
    return path


def hidden(path: Path) -> bool:
    return any(part.startswith(".") for part in Path(rel(path)).parts)


def document_files(folder: Path | None = None) -> list[Path]:
    base = folder or docs_root()
    files = [
        path for path in base.rglob("*")
        if path.is_file() and path.suffix.lower() in ALLOWED_FILE_TYPES and not hidden(path)
    ]
    return sorted(files, key=lambda path: rel(path).lower())


def folder_list() -> list[dict]:
    files = document_files()
    folders = sorted(
        (path for path in docs_root().rglob("*") if path.is_dir() and not hidden(path)),
        key=lambda path: rel(path).lower(),
    )
    result = []
    for path in folders:
        prefix = rel(path) + "/"
        result.append({
            "path": rel(path),
            "documents": sum(1 for file in files if rel(file).startswith(prefix)),
        })
    return result


def document_info(path: Path) -> dict:
    stat = path.stat()
    parent = rel(path.parent) if path.parent.resolve() != docs_root() else ""
    return {
        "file": rel(path),
        "name": path.name,
        "folder": parent,
        "bytes": stat.st_size,
        "sections": count_sections(document_text(path)),
        "updated": int(stat.st_mtime * 1000),
        "indexed": vector_store.has(rel(path)),
    }


def sync_index() -> dict:
    paths = document_files()
    on_disk = {rel(path) for path in paths}

    removed = [source for source in vector_store.sources() if source not in on_disk]
    for source in removed:
        vector_store.remove(source)

    indexed, failed = [], []
    for path in paths:
        if vector_store.has(rel(path)):
            continue
        try:
            index_file(path)
            indexed.append(rel(path))
        except Exception as error:
            failed.append(f"{rel(path)} ({error})")

    return {"indexed": indexed, "removed": removed, "failed": failed, "total": len(paths)}


@adminRoute.post("/documents")
async def uploadDocument(files: list[UploadFile], folder: str = Form("")):
    target = folder_path(folder)
    checked = []

    for file in files:
        if not file.filename:
            raise HTTPException(status_code=400, detail="File name is empty")
        if Path(file.filename).suffix.lower() not in ALLOWED_FILE_TYPES:
            raise HTTPException(status_code=415, detail=f"{file.filename}: only .txt, .md and .pdf files are allowed.")
        if is_pdf(file.filename):
            content = await file.read(MAX_PDF_BYTES + 1)
            check_pdf(file.filename, content)
        else:
            content = await file.read(MAX_BYTES + 1)
            check_text(file.filename, content)
        checked.append((file.filename, content))

    saved = []
    for filename, content in checked:
        path = target / free_name(target, filename)
        path.write_bytes(content)
        index_file(path)
        saved.append(rel(path))

    return {
        "message": "files saved successfully",
        "uploaded": saved,
    }


@docsRoute.get("/documents")
def getDocuments():
    return {
        "documents": [document_info(path) for path in document_files()],
        "folders": folder_list(),
    }


@docsRoute.get("/documents/{name:path}")
def getDocument(name: str, download: bool = False):
    file = find_document(name)
    if is_pdf(file):
        if download:
            return FileResponse(file, media_type="application/pdf", filename=file.name)
        return PlainTextResponse(document_text(file))
    return FileResponse(
        file,
        media_type="text/plain; charset=utf-8",
        filename=file.name if download else None,
    )


@adminRoute.put("/documents/{name:path}")
def saveDocument(name: str, body: SaveDocRequest):
    file = find_document(name)
    if is_pdf(file):
        raise HTTPException(status_code=400, detail="PDF files can't be edited here. Upload a new version instead.")
    check_text(file.name, body.content.encode("utf-8"))
    file.write_text(body.content, encoding="utf-8")
    index_file(file)
    return document_info(file)


@adminRoute.delete("/documents")
def deleteDocument(body: RemoveDocRequest):
    file = find_document(body.name)
    source = rel(file)
    file.unlink()
    vector_store.remove(source)
    return {"message": f"{source} deleted"}


@adminRoute.post("/folders", status_code=201)
def createFolder(body: FolderRequest):
    clean = clean_folder(body.path)
    if not clean:
        raise HTTPException(status_code=400, detail="Give the folder a name.")
    path = docs_root() / clean
    if path.exists():
        raise HTTPException(status_code=409, detail=f"A folder called {clean} already exists.")
    path.mkdir(parents=True)
    return {"path": clean, "documents": 0}


@adminRoute.delete("/folders")
def deleteFolder(body: FolderRequest):
    clean = clean_folder(body.path)
    if not clean:
        raise HTTPException(status_code=400, detail="The main library folder can't be deleted.")
    path = folder_path(clean)
    files = document_files(path)
    for file in files:
        vector_store.remove(rel(file))
    shutil.rmtree(path)
    return {"deleted": clean, "documents": len(files)}


@adminRoute.post("/reindex")
def reindex():
    started = time.perf_counter()
    paths = document_files()
    if not paths:
        raise HTTPException(status_code=409, detail="There are no documents to index.")

    on_disk = {rel(path) for path in paths}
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
