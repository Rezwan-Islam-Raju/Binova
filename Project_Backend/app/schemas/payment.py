"""পেমেন্ট মেথড ও কাস্টমার পেমেন্ট (মডিউল ১১)।"""

from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

MethodName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=50)]
MethodStatus = Literal["active", "inactive"]


class PaymentMethodCreate(BaseModel):
    name: MethodName


class PaymentMethodUpdate(BaseModel):
    name: MethodName | None = None
    status: MethodStatus | None = None


class PaymentMethodResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    status: MethodStatus
    created_at: datetime


# ---------- কাস্টমার পেমেন্ট (স্প্রিন্ট 10) ----------

PaymentAmount = Annotated[Decimal, Field(gt=0, max_digits=14, decimal_places=2)]
Note = Annotated[str | None, StringConstraints(strip_whitespace=True, max_length=1000)]


class PaymentCreate(BaseModel):
    invoice_id: int
    payment_method_id: int
    amount: PaymentAmount
    payment_date: date | None = Field(default=None, description="না দিলে আজ (বিজনেসের টাইমজোনে)")
    customer_id: int | None = Field(default=None, description="দিলে ইনভয়েসের কাস্টমারের সাথে মিলতে হবে")
    note: Note = None


class PaymentUpdate(BaseModel):
    payment_method_id: int | None = None
    amount: PaymentAmount | None = None
    payment_date: date | None = None
    note: Note = None


class PaymentRef(BaseModel):
    id: int
    name: str


class PaymentInvoiceState(BaseModel):
    """পেমেন্টের পর ইনভয়েসের অবস্থা।"""

    id: int
    invoice_no: str
    grand_total: Decimal
    paid_amount: Decimal
    due_amount: Decimal
    payment_status: str


class PaymentResponse(BaseModel):
    id: int
    amount: Decimal
    payment_date: date
    note: str | None
    payment_method: PaymentRef
    customer: PaymentRef
    invoice: PaymentInvoiceState
    created_by: int | None
    created_at: datetime
