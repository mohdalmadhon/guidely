import time

from fastapi import APIRouter, Depends, HTTPException

from backend.models.auth import authRequest
from backend.utils.auth import TOKEN_SECONDS, issue_token, require_admin, revoke_token
from backend.utils.get_env import auth_admin, get_env

authRouter = APIRouter()


@authRouter.post("/auth")
def authAdmin(payload: authRequest):
    stored = get_env("ADMIN")
    if not stored:
        raise HTTPException(status_code=500, detail="No admin password is set on the server. Run setup.sh first.")
    if not payload.password or not auth_admin(payload.password, stored):
        time.sleep(0.6)
        raise HTTPException(status_code=401, detail="That password isn't right.")
    return {"token": issue_token(), "expires_in": TOKEN_SECONDS}


@authRouter.get("/auth/check")
def checkAdmin(token: str = Depends(require_admin)):
    return {"ok": True}


@authRouter.post("/auth/logout")
def logoutAdmin(token: str = Depends(require_admin)):
    revoke_token(token)
    return {"ok": True}
