from backend.utils.constants import DOCS_DIR
from backend.utils.read_files import load_data, chunk_data
from backend.utils.embedding import embed_text
from backend.store.store import build_index, save_index


def find_section(text: str) -> str:
    for line in text.splitlines():
        if line.startswith("## "):
            return line[3:].strip()
    return ""


def main():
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
    vectors = embed_text([chunk["text"] for chunk in chunks])
    save_index(build_index(vectors), chunks)
    print(f"Indexed {len(chunks)} chunks from {len(docs)} files")


if __name__ == "__main__":
    main()