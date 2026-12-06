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

def free_name(folder: Path, filename: str) -> str:
    name = Path(filename).name
    stem = Path(name).stem
    suffix = Path(name).suffix
    candidate = name
    i = 1
    while (folder / candidate).exists():
        candidate = f"{stem} ({i}){suffix}"
        i += 1
    return candidate


