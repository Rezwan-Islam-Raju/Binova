from decimal import Decimal

from sqlalchemy import Boolean, Index, String, UniqueConstraint, text
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, IdMixin, TimestampMixin, money, tenant_fk


class Customer(IdMixin, TimestampMixin, Base):
    __tablename__ = "customers"
    __table_args__ = (UniqueConstraint("tenant_id", "phone", name="uq_customers_tenant_phone"),)

    tenant_id: Mapped[int] = tenant_fk("customers")
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    phone: Mapped[str | None] = mapped_column(String(20))
    is_walk_in: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("false"))
    # The system keeps these three calculated itself
    total_sale: Mapped[Decimal] = money()
    total_paid: Mapped[Decimal] = money()
    total_due: Mapped[Decimal] = money()


# Only one Walk-in Customer per tenant
Index("uq_customers_walk_in", Customer.tenant_id, unique=True, postgresql_where=text("is_walk_in = true"))
# Due list, dashboard, due report
Index("ix_customers_due", Customer.tenant_id, Customer.total_due.desc(), postgresql_where=Customer.total_due > 0)
