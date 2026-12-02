from pathlib import Path

def readFile(filePath: str) -> str:
    file = open(filePath)
    content = file.read()
    return content

def load_data(dir: str) -> list:
    data = []
    directory = Path(dir)
    files = list(directory.iterdir())

    for file in files:
        data.append({
            "file": file.name,
            "data": file.read_text(encoding="utf-8") 
        })

    return data