import sqlite3
from pathlib import Path


class ChunkStore:
    def __init__(self, path: str = "faiss_store/chunks.db"):
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        self.db = sqlite3.connect(path, check_same_thread=False)
        self.db.execute("""
            CREATE TABLE IF NOT EXISTS chunks (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                source      TEXT NOT NULL,
                chunk_index INTEGER NOT NULL,
                text        TEXT NOT NULL
            )
        """)
        self.db.commit()

    def add(self, chunks: list[str], source: str) -> list[int]:
        ids = []
        for i, text in enumerate(chunks):
            cur = self.db.execute(
                "INSERT INTO chunks (source, chunk_index, text) VALUES (?, ?, ?)",
                (source, i, text),
            )
            ids.append(cur.lastrowid)
        self.db.commit()
        return ids 

    def get(self, chunk_id: int) -> dict | None:
        row = self.db.execute(
            "SELECT text, source, chunk_index FROM chunks WHERE id = ?", (chunk_id,)
        ).fetchone()
        return {"text": row[0], "source": row[1], "chunk_index": row[2]} if row else None

    def ids_for_source(self, source: str) -> list[int]:
        return [r[0] for r in self.db.execute("SELECT id FROM chunks WHERE source = ?", (source,))]

    def sources(self) -> list[str]:
        return [r[0] for r in self.db.execute("SELECT DISTINCT source FROM chunks")]

    def delete_source(self, source: str) -> None:
        self.db.execute("DELETE FROM chunks WHERE source = ?", (source,))
        self.db.commit()