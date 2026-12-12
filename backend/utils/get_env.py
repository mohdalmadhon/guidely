import hashlib
import hmac
import os

from dotenv import load_dotenv

from backend.utils.constants import ENV_PATH

load_dotenv(ENV_PATH)


def get_env(key: str) -> str | None:
    return os.getenv(key)


def auth_admin(password: str, stored: str) -> bool:
    attempt = hashlib.sha256(password.encode()).hexdigest()
    return hmac.compare_digest(attempt, stored.strip().lower())
