"""Customer (module 9)."""

from datetime import date, datetime
from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, ConfigDict, StringConstraints, field_validator

CustomerName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
Phone = Annotated[str, StringConstraints(strip_whitespace=True, max_length=20, pattern=r"^[0-9+\-() ]*$")]


class _PhoneMixin(BaseModel):
    @field_validator("phone", mode="after", check_fields=False)
    @classmethod
    def empty_phone_is_none(cls, value: str | None) -> str | None:
        return value or None


class CustomerCreate(_PhoneMixin):
    name: CustomerName
    phone: Phone | None = None


class CustomerUpdate(_PhoneMixin):
    name: CustomerName | None = None
    phone: Phone | None = None


class CustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    phone: str | None
    is_walk_in: bool
    total_sale: Decimal
    total_paid: Decimal
    total_due: Decimal
    created_at: datetime


class CustomerInvoiceSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    invoice_no: str
    invoice_date: date
    status: str
    payment_status: str
    grand_total: Decimal
    paid_amount: Decimal
    due_amount: Decimal


class CustomerPaymentSummary(BaseModel):
    id: int
    invoice_id: int
    invoice_no: str
    amount: Decimal
    payment_method: str
    payment_date: date
    note: str | None
