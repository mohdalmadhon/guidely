from langchain_experimental.text_splitter import SemanticChunker
from backend.RAG.embedding import embeddings

splitter = SemanticChunker(embeddings)

def split_chunks(text: str) -> list[str]:
    text = text.strip()
    if not text:
        return []
    
    chunks = splitter.split_text(text)
    return chunks