from fastapi import FastAPI

from backend.routes.search import Searcrouter

app = FastAPI()

app.include_router(Searcrouter, prefix="/api")