
from backend.utils.read_files import read_file
from backend.utils.constants import DOCS_DIR
from backend.utils.read_files import load_data
from pathlib import Path
from backend.utils.read_files import chunk_data
raw_data = load_data(DOCS_DIR)

chunks = chunk_data(raw_data)
print(chunks[0].page_content)
print(chunks[0].metadata) 



