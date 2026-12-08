"""প্রোডাক্ট ক্যাটাগরি (মডিউল ৬)।"""

from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

CategoryName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]


class CategoryWrite(BaseModel):
    name: CategoryName


class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    image_url: str | None
    position: int
    created_at: datetime


class ReorderRequest(BaseModel):
    """Drag & Drop-এর পর নতুন ক্রম: প্রথম id = position 1।"""

    ids: Annotated[list[int], Field(min_length=1, max_length=1000)]
