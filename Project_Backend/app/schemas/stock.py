"""স্টক (মডিউল ৮, FIFO)।"""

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
    """শুধু অবিক্রিত লেয়ার বদলানো যায়। প্রোডাক্ট বদলানো যায় না।"""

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
    is_locked: bool = Field(description="এই লেয়ার থেকে বিক্রি হয়েছে, তাই আর Edit / Delete করা যায় না")
    created_by: int | None
    created_at: datetime


class StockItem(BaseModel):
    """প্রোডাক্ট অনুযায়ী বর্তমান স্টক।"""

    product_id: int
    code: str
    name: str
    category: str
    unit: str | None
    status: str
    stock: Decimal
    lowest_quantity: Decimal
    is_low_stock: bool
