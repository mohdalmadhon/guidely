from langchain_huggingface import HuggingFaceEmbeddings

embeddings = HuggingFaceEmbeddings(model_name="BAAI/bge-small-en-v1.5")

def vector_embedding(chunks: list[str]) -> list[list[float]]:
    if not chunks:
        return []
    vectors = embeddings.embed_documents(chunks)
    return vectors