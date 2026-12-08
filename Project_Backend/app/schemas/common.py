"""সব API-র কমন রেসপন্স ফরম্যাট।"""

from typing import Any, Generic, TypeVar

from pydantic import BaseModel, Field

T = TypeVar("T")


class PageMeta(BaseModel):
    page: int = Field(ge=1)
    per_page: int = Field(ge=1)
    total: int = Field(ge=0)
    last_page: int = Field(ge=1)


class Page(BaseModel, Generic[T]):
    """লিস্ট API-র রেসপন্স: items + পেজিনেশন তথ্য।"""

    items: list[T]
    meta: PageMeta


class MessageResponse(BaseModel):
    message: str


class ErrorBody(BaseModel):
    code: str
    message: str
    details: Any = None


class ErrorResponse(BaseModel):
    """সব এরর এই আকারে আসে (core/errors.py)।"""

    error: ErrorBody


class HealthResponse(BaseModel):
    status: str
    app: str
    version: str
    environment: str
    database: str
