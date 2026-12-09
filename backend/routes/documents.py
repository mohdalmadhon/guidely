from fastapi import APIRouter, UploadFile, HTTPException
from fastapi.responses import FileResponse
from pathlib import Path
from backend.utils.constants import DOCS, ALLOWED_FILE_TYPES
from backend.utils.read_files import free_name
from backend.models.record import RemoveDocRequest
from backend.RAG.chunking import split_chunks
from backend.models.embedding import embedding_model
from backend.store.vectors import vector_store

docsRoute = APIRouter()

@docsRoute.post("/documents")
async def uploadDocument(files: list[UploadFile]):
    folder = Path(DOCS)
    folder.mkdir(parents=True, exist_ok=True)
    saved = []

    for file in files:
        if not file.filename:
            raise HTTPException(status_code=400, detail="File name is empty")
        
        if Path(file.filename).suffix.lower() not in ALLOWED_FILE_TYPES:
            raise HTTPException(status_code=415, detail=f"{file.filename}: only .txt and .md files are allowed.")
        
        name = free_name(folder, file.filename or "")
        content = await file.read()
        (folder / name).write_bytes(content)
        saved.append(name)

    ## chunks the text
    chunks = split_chunks(content.decode("utf-8", errors="ingore"))
    vectors = embedding_model.embed_documents(chunks)
    vector_store.add(chunks, vectors, file.filename)
    
    print(f"first vector: ", vectors[0])
    
    return {
        "message": "files saved successfully",
        "uploaded": saved,
    }
            
@docsRoute.get("/documents")
def getDocuments():
    docs = []
    folder = Path(DOCS)
    if not folder.exists():
        return {"documents": docs}

    files = [path for path in folder.iterdir() if path.is_file()]
    for file in sorted(files):
        if file.suffix.lower() not in ALLOWED_FILE_TYPES:
            continue
        stat = file.stat()
        docs.append({
            "file": file.name,
            "bytes": stat.st_size,
            "updated": int(stat.st_mtime * 1000),
        })
    
    return {"documents": docs}

@docsRoute.get("/documents/{name}")
def getDocument(name: str, download: bool = False):
    file = Path(DOCS) / Path(name).name

    if not file.is_file() or file.suffix.lower() not in ALLOWED_FILE_TYPES:
        raise HTTPException(status_code=404, detail=f"{name} doesn't exist.")

    return FileResponse(
        file,
        media_type="text/plain; charset=utf-8",
        filename=file.name if download else None,
    )

@docsRoute.delete("/documents")
def deleteDocument(body: RemoveDocRequest):
    file = Path(DOCS) / Path(body.name).name

    if not file.is_file():
        raise HTTPException(status_code=404, detail=f"{body.name} doesn't exist.")

    file.unlink()
    return {"message": f"{file.name} deleted"}