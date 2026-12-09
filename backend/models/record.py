from pydantic import BaseModel


class RemoveDocRequest(BaseModel):
    name: str


class SaveDocRequest(BaseModel):
    content: str


class FolderRequest(BaseModel):
    path: str
