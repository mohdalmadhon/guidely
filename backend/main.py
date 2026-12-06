from fastapi import FastAPI
from backend.routes.documents import docsRoute

app = FastAPI()

app.include_router(docsRoute, prefix="/api")