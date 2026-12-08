from decimal import Decimal

from sqlalchemy import CHAR, CheckConstraint, String, Text, UniqueConstraint, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import PERCENT, QUANTITY, Base, IdMixin, TimestampMixin, tenant_fk


class BusinessSettings(IdMixin, TimestampMixin, Base):
    """প্রতি টেন্যান্টের একটাই সেটিংস (tenants 1 : 0..1)।"""

    __tablename__ = "business_settings"
    __table_args__ = (
        UniqueConstraint("tenant_id", name="uq_business_settings_tenant"),
        CheckConstraint("vat_percentage BETWEEN 0 AND 100", name="ck_business_settings_vat"),
        CheckConstraint("invoice_type IN ('standard', 'thermal')", name="ck_business_settings_invoice_type"),
    )

    tenant_id: Mapped[int] = tenant_fk("business_settings")
    logo_url: Mapped[str | None] = mapped_column(String(500))
    business_name: Mapped[str] = mapped_column(String(150), nullable=False)
    email: Mapped[str | None] = mapped_column(String(150))
    phone: Mapped[str | None] = mapped_column(String(20))
    address: Mapped[str | None] = mapped_column(Text)
    vat_percentage: Mapped[Decimal] = mapped_column(PERCENT, nullable=False, server_default=text("0"))
    lowest_quantity: Mapped[Decimal] = mapped_column(QUANTITY, nullable=False, server_default=text("0"))
    currency_code: Mapped[str] = mapped_column(CHAR(3), nullable=False, server_default="BDT")
    invoice_type: Mapped[str] = mapped_column(String(20), nullable=False, server_default="standard")

    tenant = relationship("Tenant")
