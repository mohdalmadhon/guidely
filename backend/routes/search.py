from fastapi import APIRouter, HTTPException
from backend.models.searching import QueryRequest
from backend.models.embedding import embedding_model
from backend.store.vectors import vector_store

searchRouter = APIRouter()

searchRouter.post("/search")
def searchQuery(body: QueryRequest):
    q = body.question.strip()
    if not q:
         raise HTTPException(status_code=400, detail="query is empty")
     
    vector = embedding_model.embed_query(q)
    results =  vector_store.search(vector)
    
    return { "results": results}