from pydantic import BaseModel


class authRequest(BaseModel):
    password: str
