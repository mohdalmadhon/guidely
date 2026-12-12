import secrets
import time

from fastapi import Header, HTTPException

TOKEN_SECONDS = 8 * 60 * 60
tokens: dict[str, float] = {}


def issue_token() -> str:
    now = time.time()
    for token, expires in list(tokens.items()):
        if expires < now:
            tokens.pop(token, None)
    token = secrets.token_urlsafe(32)
    tokens[token] = now + TOKEN_SECONDS
    return token


def revoke_token(token: str) -> None:
    tokens.pop(token, None)


def token_from(authorization: str) -> str:
    scheme, _, token = authorization.partition(" ")
    return token if scheme.lower() == "bearer" else ""


def require_admin(authorization: str = Header(default="")) -> str:
    token = token_from(authorization)
    expires = tokens.get(token)
    if not expires or expires < time.time():
        tokens.pop(token, None)
        raise HTTPException(status_code=401, detail="Log in as an admin to do this.")
    return token
