"""Business settings (module 4)."""

from datetime import datetime
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

from app.schemas.auth import Email

InvoiceType = Literal["standard", "thermal"]


class BusinessSettingsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    tenant_id: int
    logo_url: str | None
    business_name: str
    email: str | None
    phone: str | None
    address: str | None
    vat_percentage: Decimal
    lowest_quantity: Decimal
    currency_code: str
    invoice_type: InvoiceType
    updated_at: datetime


class BusinessSettingsUpdate(BaseModel):
    """All settings at once (PUT). Logo goes through a separate API."""

    business_name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=150)]
    email: Email | None = None
    phone: Annotated[str | None, StringConstraints(strip_whitespace=True, max_length=20)] = None
    address: Annotated[str | None, StringConstraints(strip_whitespace=True, max_length=1000)] = None
    vat_percentage: Annotated[Decimal, Field(ge=0, le=100, max_digits=5, decimal_places=2)]
    lowest_quantity: Annotated[Decimal, Field(ge=0, max_digits=12, decimal_places=3)]
    currency_code: Annotated[str, StringConstraints(pattern=r"^[A-Z]{3}$")] = "BDT"
    invoice_type: InvoiceType = "standard"
