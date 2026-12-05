from pydantic import BaseModel

class AskRequest(BaseModel):
    question: str

class Source(BaseModel):
    file: str
    section: str
    snippet: str
    score: float

class AskResponse(BaseModel):
    answer: str | None
    sources: list[Source]