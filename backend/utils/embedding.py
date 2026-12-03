import os

import numpy as np
from sentence_transformers import SentenceTransformer

MODEL = os.getenv("EMBEDDING_MODEL", "all-MiniLM-L6-v2")

_model = None


def get_model() -> SentenceTransformer:
    global _model
    if _model is None:
        _model = SentenceTransformer(MODEL)
    return _model


def embed_text(texts: list[str]) -> np.ndarray:
    vectors = get_model().encode(texts, batch_size=32, normalize_embeddings=True)
    return np.asarray(vectors, dtype="float32")