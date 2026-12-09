from pathlib import Path

import faiss
import numpy as np


class FaissIndex:
    def __init__(self, dim: int, path: str = "faiss_store/index.faiss"):
        self.path = Path(path)
        self.path.parent.mkdir(parents=True, exist_ok=True)

        if self.path.exists():
            self.index = faiss.read_index(str(self.path))
            if self.index.d != dim:
                raise ValueError(f"Saved index has dim {self.index.d}, model has {dim}")
        else:
            self.index = faiss.IndexIDMap(faiss.IndexFlatIP(dim))

    @staticmethod
    def _to_array(vectors) -> np.ndarray:
        arr = np.asarray(vectors, dtype="float32")
        faiss.normalize_L2(arr)
        return arr

    def add(self, vectors, ids: list[int]) -> None:
        self.index.add_with_ids(self._to_array(vectors), np.array(ids, dtype="int64"))

    def search(self, query_vector, k: int = 4) -> list[tuple[int, float]]:
        if self.index.ntotal == 0:
            return []
        scores, ids = self.index.search(self._to_array([query_vector]), k)
        return [(int(i), float(s)) for i, s in zip(ids[0], scores[0]) if i != -1]

    def remove(self, ids: list[int]) -> None:
        self.index.remove_ids(np.array(ids, dtype="int64"))

    def save(self) -> None:
        faiss.write_index(self.index, str(self.path))

    @property
    def size(self) -> int:
        return self.index.ntotal