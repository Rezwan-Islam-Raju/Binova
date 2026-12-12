"""Sales return and wastage (module 12)."""

from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints

ReturnType = Literal["restock", "wastage"]
Qty = Annotated[Decimal, Field(gt=0, max_digits=12, decimal_places=3)]


class ReturnItemIn(BaseModel):
    invoice_item_id: int
    quantity: Qty
    return_type: ReturnType = Field(description="restock = back into stock, wastage = scrapped (loss equal to purchase cost)")


class ReturnCreate(BaseModel):
    invoice_id: int
    items: Annotated[list[ReturnItemIn], Field(min_length=1, max_length=200)]
    return_date: date | None = Field(default=None, description="Defaults to today")
    refund_method_id: int | None = Field(default=None, description="Required if the return refund exceeds the Due")
    note: Annotated[str | None, StringConstraints(strip_whitespace=True, max_length=1000)] = None


class ReturnPreviewRequest(BaseModel):
    invoice_id: int
    items: Annotated[list[ReturnItemIn], Field(min_length=1, max_length=200)]


class ReturnPreviewLine(BaseModel):
    invoice_item_id: int
    return_value: Decimal


class ReturnPreview(BaseModel):
    lines: list[ReturnPreviewLine]
    return_value: Decimal
    due_adjusted_amount: Decimal = Field(description="Amount deducted from the invoice's Due")
    refund_amount: Decimal = Field(description="Amount to refund the customer (refund_method required if non-zero)")
    invoice_fully_returned: bool


class Ref(BaseModel):
    id: int
    name: str


class ReturnableItem(BaseModel):
    invoice_item_id: int
    product_id: int
    product_code: str
    product_name: str
    sold_quantity: Decimal
    returned_quantity: Decimal
    returnable_quantity: Decimal
    unit_return_value: Decimal = Field(description="What the customer receives per returned unit (incl. discount and VAT)")


class ReturnableItemsResponse(BaseModel):
    invoice_id: int
    invoice_no: str
    status: str
    due_amount: Decimal
    items: list[ReturnableItem]


class ReturnItemOut(BaseModel):
    id: int
    invoice_item_id: int
    product_id: int
    product_code: str
    product_name: str
    quantity: Decimal
    return_type: ReturnType
    return_value: Decimal
    loss_amount: Decimal


class InvoiceAfterReturn(BaseModel):
    id: int
    invoice_no: str
    status: str
    payment_status: str
    grand_total: Decimal
    return_amount: Decimal
    refund_amount: Decimal
    due_amount: Decimal


class ReturnSummary(BaseModel):
    id: int
    return_no: str
    return_date: date
    invoice: InvoiceAfterReturn
    customer: Ref
    return_value: Decimal
    due_adjusted_amount: Decimal
    refund_amount: Decimal
    refund_method: Ref | None


class ReturnDetail(ReturnSummary):
    items: list[ReturnItemOut]
    note: str | None
    created_by: int | None
    created_at: datetime


class WastageItem(BaseModel):
    id: int
    return_id: int
    return_no: str
    return_date: date
    invoice_no: str
    product_id: int
    product_code: str
    product_name: str
    quantity: Decimal
    loss_amount: Decimal


class WastagePage(BaseModel):
    items: list[WastageItem]
    total_loss: Decimal = Field(description="Total loss across all filtered wastage (not just this page)")
    meta: dict[str, int]
