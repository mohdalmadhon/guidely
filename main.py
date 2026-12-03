
from backend.utils.read_files import read_file
from backend.utils.constants import DOCS_DIR
from backend.utils.read_files import load_data
from pathlib import Path
from backend.utils.read_files import chunk_data
from backend.utils.embedding import embed_text

raw_data = load_data(DOCS_DIR)

chunks = chunk_data(raw_data)
chunk_vectors = embed_text([c.page_content for c in chunks])
print(chunk_vectors)


