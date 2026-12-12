"""Stock (module 8, FIFO)."""

from datetime import date, datetime
from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, Field

Quantity = Annotated[Decimal, Field(gt=0, max_digits=12, decimal_places=3)]
UnitCost = Annotated[Decimal, Field(ge=0, max_digits=14, decimal_places=2)]


class StockLayerCreate(BaseModel):
    product_id: int
    purchase_unit_cost: UnitCost
    quantity: Quantity
    stock_date: date


class StockLayerUpdate(BaseModel):
    """Only unsold layers can be changed. The product cannot be changed."""

    purchase_unit_cost: UnitCost | None = None
    quantity: Quantity | None = None
    stock_date: date | None = None


class ProductRef(BaseModel):
    id: int
    code: str
    name: str


class StockLayerResponse(BaseModel):
    id: int
    product: ProductRef
    purchase_unit_cost: Decimal
    quantity: Decimal
    remaining_quantity: Decimal
    sold_quantity: Decimal
    stock_date: date
    is_locked: bool = Field(description="Sales have been made from this layer, so it can no longer be edited or deleted")
    created_by: int | None
    created_at: datetime


class StockItem(BaseModel):
    """Current stock per product."""

    product_id: int
    code: str
    name: str
    category: str
    unit: str | None
    status: str
    stock: Decimal
    lowest_quantity: Decimal
    is_low_stock: bool
