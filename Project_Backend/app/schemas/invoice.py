"""Sales invoices (module 10)."""

from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints

Qty = Annotated[Decimal, Field(gt=0, max_digits=12, decimal_places=3)]
Amount = Annotated[Decimal, Field(ge=0, max_digits=14, decimal_places=2)]
InvoiceStatus = Literal["draft", "completed", "returned"]
PaymentStatus = Literal["unpaid", "partial", "paid", "settled"]


# ---------- Requests ----------


class InvoiceLineIn(BaseModel):
    product_id: int
    quantity: Qty
    unit_price: Amount | None = Field(default=None, description="Defaults to the product's Sales Price")
    line_discount_amount: Amount = Decimal("0")


class InvoicePreviewRequest(BaseModel):
    lines: Annotated[list[InvoiceLineIn], Field(min_length=1, max_length=200)]
    invoice_discount_amount: Amount = Decimal("0")


class InvoiceCreate(InvoicePreviewRequest):
    customer_id: int | None = Field(default=None, description="Defaults to Walk-in Customer")
    invoice_date: date | None = Field(default=None, description="Defaults to today")
    note: Annotated[str | None, StringConstraints(strip_whitespace=True, max_length=2000)] = None


class InvoiceUpdate(InvoiceCreate):
    """Saves a Draft invoice in full (including lines)."""


# ---------- Responses ----------


class LineTotals(BaseModel):
    product_id: int
    quantity: Decimal
    unit_price: Decimal
    line_gross: Decimal
    line_discount_amount: Decimal
    line_total: Decimal


class InvoiceTotals(BaseModel):
    lines: list[LineTotals]
    sub_total: Decimal
    invoice_discount_amount: Decimal
    taxable_amount: Decimal
    vat_rate: Decimal
    vat_amount: Decimal
    grand_total: Decimal


class Ref(BaseModel):
    id: int
    name: str


class InvoiceLineOut(LineTotals):
    id: int
    product_code: str
    product_name: str
    returned_quantity: Decimal
    cost_of_goods: Decimal | None = Field(description="Actual FIFO purchase cost; available once Completed")


class InvoicePaymentOut(BaseModel):
    id: int
    amount: Decimal
    payment_method: str
    payment_date: date


class InvoiceSummary(BaseModel):
    id: int
    invoice_no: str
    invoice_date: date
    customer: Ref
    status: InvoiceStatus
    payment_status: PaymentStatus
    grand_total: Decimal
    paid_amount: Decimal
    due_amount: Decimal


class InvoiceDetail(InvoiceSummary):
    lines: list[InvoiceLineOut]
    sub_total: Decimal
    invoice_discount_amount: Decimal
    taxable_amount: Decimal
    vat_rate: Decimal
    vat_amount: Decimal
    return_amount: Decimal
    refund_amount: Decimal
    cost_of_goods: Decimal | None
    note: str | None
    completed_at: datetime | None
    created_by: int | None
    created_at: datetime
    payments: list[InvoicePaymentOut]
