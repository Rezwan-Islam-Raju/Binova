from datetime import date
from decimal import Decimal

from sqlalchemy import CheckConstraint, Date, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import QUANTITY, Base, IdMixin, TimestampMixin, fk, money, tenant_fk


class StockLayer(IdMixin, TimestampMixin, Base):
    """FIFO স্টক লেয়ার / ব্যাচ। প্রতিবার স্টক যোগ করলে একটা নতুন লেয়ার।"""

    __tablename__ = "stock_layers"
    __table_args__ = (
        CheckConstraint("purchase_unit_cost >= 0", name="ck_stock_layers_cost"),
        CheckConstraint("quantity > 0", name="ck_stock_layers_quantity"),
        # remaining কখনও ০-এর নিচে বা quantity-র বেশি নয়
        CheckConstraint("remaining_quantity >= 0 AND remaining_quantity <= quantity", name="ck_stock_layers_remaining"),
    )

    tenant_id: Mapped[int] = tenant_fk("stock_layers")
    product_id: Mapped[int] = fk("products.id", "fk_stock_layers_product", ondelete="RESTRICT")
    purchase_unit_cost: Mapped[Decimal] = money(default=False)
    quantity: Mapped[Decimal] = mapped_column(QUANTITY, nullable=False)
    remaining_quantity: Mapped[Decimal] = mapped_column(QUANTITY, nullable=False)
    stock_date: Mapped[date] = mapped_column(Date, nullable=False)
    created_by: Mapped[int | None] = fk("users.id", "fk_stock_layers_created_by", nullable=True)

    product = relationship("Product")


# FIFO-র মূল ইনডেক্স: শুধু যেসব লেয়ারে স্টক বাকি আছে
Index(
    "ix_stock_layers_fifo",
    StockLayer.product_id,
    StockLayer.stock_date,
    StockLayer.id,
    postgresql_include=["remaining_quantity"],
    postgresql_where=StockLayer.remaining_quantity > 0,
)
Index("ix_stock_layers_tenant_date", StockLayer.tenant_id, StockLayer.stock_date.desc())
