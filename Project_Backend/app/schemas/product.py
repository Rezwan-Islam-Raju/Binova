"""Product (module 7)."""

from datetime import datetime
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

ProductName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=150)]
Price = Annotated[Decimal, Field(ge=0, max_digits=14, decimal_places=2)]
ProductStatus = Literal["active", "inactive"]


class ProductCreate(BaseModel):
    """The code must not be sent; the backend generates it."""

    name: ProductName
    category_id: int
    unit_id: int | None = None
    color_id: int | None = None
    size_id: int | None = None
    sales_price: Price
    status: ProductStatus = "active"


class ProductUpdate(BaseModel):
    """Only sent fields are changed. Send null to remove an attribute."""

    name: ProductName | None = None
    category_id: int | None = None
    unit_id: int | None = None
    color_id: int | None = None
    size_id: int | None = None
    sales_price: Price | None = None


class ProductStatusUpdate(BaseModel):
    status: ProductStatus


class ProductReorder(BaseModel):
    """Drag & Drop: the products that were reordered, in their new order.
    They swap only within their own previous positions (can be sorted by page or category)."""

    ids: Annotated[list[int], Field(min_length=1, max_length=500)]


class Ref(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


class ProductResponse(BaseModel):
    id: int
    code: str
    name: str
    category: Ref
    unit: Ref | None
    color: Ref | None
    size: Ref | None
    sales_price: Decimal
    image_url: str | None
    status: ProductStatus
    position: int
    stock: Decimal = Field(description="Sum of remaining_quantity across all FIFO layers")
    is_low_stock: bool = Field(description="Stock is at or below the Lowest Quantity in business settings")
    created_at: datetime
    updated_at: datetime
