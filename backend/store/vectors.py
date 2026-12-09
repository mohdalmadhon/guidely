import threading

from backend.store.chunks import ChunkStore
from backend.store.fiass import FaissIndex
from backend.models.embedding import embedding_model

class VectorStore:
    def __init__(self, dim: int):
        self.index = FaissIndex(dim)
        self.chunks = ChunkStore()
        self.lock = threading.Lock()

    def add(self, chunks: list[str], vectors: list[list[float]], source: str) -> None:
        with self.lock:
            self._delete(source)                     
            ids = self.chunks.add(chunks, source)    
            self.index.add(vectors, ids)             
            self.index.save()

    def search(self, query_vector: list[float], k: int = 4) -> list[dict]:
        with self.lock:
            results = []
            for chunk_id, score in self.index.search(query_vector, k):  
                chunk = self.chunks.get(chunk_id)                       
                if chunk:
                    results.append({**chunk, "score": score})
            return results

    def remove(self, source: str) -> None:
        with self.lock:
            self._delete(source)
            self.index.save()

    def has(self, source: str) -> bool:
        return bool(self.chunks.ids_for_source(source))

    def sources(self) -> list[str]:
        return self.chunks.sources()

    def _delete(self, source: str) -> None:
        ids = self.chunks.ids_for_source(source)
        if ids:
            self.index.remove(ids)
            self.chunks.delete_source(source)
            
            
vector_store = VectorStore(embedding_model.dim)
