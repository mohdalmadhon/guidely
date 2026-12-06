import json
from pathlib import Path

import faiss
import numpy as np

from backend.utils.constants import BACKEND_DIR

INDEX_DIR = BACKEND_DIR / "data" / "index"
INDEX_PATH = INDEX_DIR / "index.faiss"
CHUNKS_PATH = INDEX_DIR / "chunks.json"

class IndexNotFoundError(Exception):
    pass

def save_index(index: faiss.Index, chunks: list[dict]) -> None:
    if index.ntotal != len(chunks):
        raise ValueError(f"Index has {index.ntotal} vectors but there are {len(chunks)} chunks")
    INDEX_DIR.mkdir(parents=True, exist_ok=True)
    faiss.write_index(index, str(INDEX_PATH))
    CHUNKS_PATH.write_text(json.dumps(chunks, ensure_ascii=False, indent=2), encoding="utf-8")


def load_index() -> tuple[faiss.Index, list[dict]]:
    if not INDEX_PATH.exists() or not CHUNKS_PATH.exists():
        raise IndexNotFoundError("No index found. Upload documents and run indexing first.")
    index = faiss.read_index(str(INDEX_PATH))
    chunks = json.loads(CHUNKS_PATH.read_text(encoding="utf-8"))
    return index, chunks
def build_index(vectors: np.ndarray) -> faiss.Index:
    vectors = np.ascontiguousarray(vectors, dtype="float32")
    index = faiss.IndexFlatIP(vectors.shape[1])
    index.add(vectors)
    return index