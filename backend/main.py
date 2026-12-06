from fastapi import FastAPI

from backend.routes.search import Searcrouter
from backend.routes.documents import adminRouter

app = FastAPI()

app.include_router(Searcrouter, prefix="/api")
app.include_router(adminRouter, prefix="/api")