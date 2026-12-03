
import faiss
import numpy as np

def search(index: faiss.Index, chunks: list[dict], query_vector: np.ndarray, k: int = 3) -> list[dict]:
    query_vector = np.ascontiguousarray(query_vector, dtype="float32").reshape(1, -1)
    scores, positions = index.search(query_vector, min(k, index.ntotal))
    results = []
    for score, position in zip(scores[0], positions[0]):
        if position == -1:
            continue
        results.append({**chunks[position], "score": float(score)})
    return results