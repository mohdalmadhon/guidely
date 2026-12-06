import time

from backend.utils.constants import DOCS_DIR
from backend.utils.read_files import load_data, chunk_data
from backend.utils.embedding import embed_text
from backend.store.store import build_index, save_index


class NothingToIndexError(Exception):
    pass


def find_section(text: str) -> str:
    for line in text.splitlines():
        if line.startswith("## "):
            return line[3:].strip()
    return ""


def rebuild() -> dict:
    started = time.perf_counter()
    docs = load_data(DOCS_DIR)
    pieces = chunk_data(docs)
    chunks = [
        {
            "file": piece.metadata["source"],
            "section": find_section(piece.page_content),
            "text": piece.page_content,
        }
        for piece in pieces
    ]
    if not chunks:
        raise NothingToIndexError("There are no documents to index.")
    vectors = embed_text([chunk["text"] for chunk in chunks])
    save_index(build_index(vectors), chunks)
    return {
        "files": len(docs),
        "chunks": len(chunks),
        "seconds": round(time.perf_counter() - started, 2),
        "at": int(time.time() * 1000),
    }


def main():
    report = rebuild()
    print(f"Indexed {report['chunks']} chunks from {report['files']} files in {report['seconds']} s")


if __name__ == "__main__":
    main()
