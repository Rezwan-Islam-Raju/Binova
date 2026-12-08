"""সব SQLAlchemy মডেলের বেস ও কমন কলাম।

স্কিমা ডেফিনেশনের নিয়ম:
- id: BIGINT GENERATED ALWAYS AS IDENTITY
- টাকা: NUMERIC(14,2) · পরিমাণ: NUMERIC(12,3)
- created_at / updated_at: ডেটাবেসে DEFAULT now(); UPDATE-এ ORM নিজে now() বসায় (ডেটাবেসে trigger নেই)
"""

from datetime import datetime
from decimal import Decimal

from sqlalchemy import BigInteger, DateTime, ForeignKey, Identity, MetaData, Numeric, String, func, text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

# নাম না দেওয়া constraint-এর জন্য; বাকিগুলোর নাম মডেলে নিজে দেওয়া আছে (স্কিমা ফাইলের নামেই)।
# CHECK-এর জন্য convention নেই: সব CHECK-এর নাম মডেলে সরাসরি দেওয়া।
NAMING_CONVENTION = {
    "pk": "pk_%(table_name)s",
    "ix": "ix_%(table_name)s_%(column_0_name)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s",
}

MONEY = Numeric(14, 2)
QUANTITY = Numeric(12, 3)
PERCENT = Numeric(5, 2)


class Base(DeclarativeBase):
    metadata = MetaData(naming_convention=NAMING_CONVENTION)
    type_annotation_map = {Decimal: MONEY}


class IdMixin:
    id: Mapped[int] = mapped_column(BigInteger, Identity(always=True), primary_key=True)


class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )


def tenant_fk(table: str) -> Mapped[int]:
    """প্রতিটা টেন্যান্ট-ভিত্তিক টেবিলের tenant_id কলাম।"""
    return mapped_column(BigInteger, ForeignKey("tenants.id", name=f"fk_{table}_tenant"), nullable=False)


def fk(target: str, name: str, *, nullable: bool = False, ondelete: str | None = None) -> Mapped:
    """BIGINT foreign key, স্কিমার নাম ও ON DELETE নিয়ম সহ।"""
    return mapped_column(BigInteger, ForeignKey(target, name=name, ondelete=ondelete), nullable=nullable)


def status_column() -> Mapped[str]:
    return mapped_column(String(20), nullable=False, server_default="active")


def money(default: bool = True) -> Mapped[Decimal]:
    if default:
        return mapped_column(MONEY, nullable=False, server_default=text("0"))
    return mapped_column(MONEY, nullable=False)
