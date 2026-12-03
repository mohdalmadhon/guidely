from pathlib import Path
from langchain_text_splitters import RecursiveCharacterTextSplitter

def read_file(filePath: str) -> str:
    file = open(filePath)
    content = file.read()
    return content

def load_data(folder: str) -> list[dict]:
    data = []
    for file in Path(folder).iterdir():
        if not file.is_file():      
            continue
        data.append({
            "file": file.name,
            "data": file.read_text(encoding="utf-8"),
        })
    return data

def chunk_data(docs: list[dict]) -> list:
    splitter = RecursiveCharacterTextSplitter(chunk_size=400, chunk_overlap=80)
    return splitter.create_documents(
        texts=[d["data"] for d in docs],
        metadatas=[{"source": d["file"]} for d in docs],
    )


