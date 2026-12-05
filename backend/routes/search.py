from fastapi import APIRouter, HTTPException
from backend.models.record import *
from backend.utils.embedding import embed_text
from backend.store.search import search
from fastapi.responses import JSONResponse
from fastapi.encoders import jsonable_encoder
from backend.store.store import IndexNotFoundError, load_index
from backend.utils.read_files import load_data
Searcrouter = APIRouter()

@Searcrouter.post("/ask", response_model=AskResponse)
def ask(body: AskRequest):
    MIN_SCORE = 0.30
    question = body.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="The question is empty.")

    try:
        index, chunks = load_index()
    except IndexNotFoundError:
        raise HTTPException(status_code=409, detail="No documents are indexed yet. Add documents and re-index first.")

    question_vector = embed_text([question])
    results = search(index, chunks, question_vector, 1)
    top = results[0] if results and results[0]["score"] >= MIN_SCORE else None

    sources = []
    if top:
        sources.append(
            Source(
                file=top["file"],
                section=top["section"],
                snippet=top["text"][:220].replace("\n", " "),
                score=round(top["score"], 3),
            )
        )

    return AskResponse(
        answer=top["text"] if top else None,
        sources=sources,
    )