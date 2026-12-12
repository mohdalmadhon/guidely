from contextlib import asynccontextmanager

from fastapi import FastAPI

from backend.routes.auth import authRouter
from backend.routes.documents import adminRoute, docsRoute, sync_index
from backend.routes.search import searchRouter


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("Checking that every document is embedded...")
    report = sync_index()
    print(
        f"Embedded {len(report['indexed'])} new documents, "
        f"removed {len(report['removed'])} deleted ones, "
        f"{report['total']} documents ready."
    )
    for name in report["failed"]:
        print(f"Could not embed {name}")
    yield


app = FastAPI(lifespan=lifespan)
app.include_router(docsRoute, prefix="/api")
app.include_router(adminRoute, prefix="/api")
app.include_router(authRouter, prefix="/api")
app.include_router(searchRouter, prefix="/api")
