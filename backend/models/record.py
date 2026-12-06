from pydantic import BaseModel

class RemoveDocRequest(BaseModel):
    name: str