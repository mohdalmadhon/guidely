from pathlib import Path

from backend.utils.constants import DOCS_DIR
from backend.utils.read_files import load_data, chunk_data
from backend.utils.embedding import embed_text
from backend.store.store import build_index, save_index
from backend.store.search import search

raw_data = load_data(DOCS_DIR)
documents = chunk_data(raw_data)

chunks = [
    {
        "file": Path(str(doc.metadata.get("source", "unknown"))).name,
        "section": doc.metadata.get("section", "Introduction"),
        "text": doc.page_content,
    }
    for doc in documents
]

chunk_vectors = embed_text([c["text"] for c in chunks])
index = build_index(chunk_vectors)
save_index(index, chunks)

question = embed_text(["How many days of annual leave do I get?"])
for r in search(index, chunks, question):
    print(round(r["score"], 2), r["file"], "|", r["section"])
    print(r["text"])
    print("-" * 60)
    break