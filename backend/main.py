from fastapi import FastAPI
from backend.routes.documents import docsRoute
from backend.routes.search import searchRouter

app = FastAPI()

app.include_router(docsRoute, prefix="/api")
app.include_router(searchRouter, prefix="/api")