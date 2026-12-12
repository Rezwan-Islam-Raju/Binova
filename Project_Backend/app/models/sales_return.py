from datetime import date
from decimal import Decimal

from sqlalchemy import CheckConstraint, Date, Index, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import QUANTITY, Base, IdMixin, TimestampMixin, fk, money, tenant_fk


class SalesReturn(IdMixin, TimestampMixin, Base):
    __tablename__ = "sales_returns"
    __table_args__ = (UniqueConstraint("tenant_id", "return_no", name="uq_sales_returns_tenant_no"),)

    tenant_id: Mapped[int] = tenant_fk("sales_returns")
    return_no: Mapped[str] = mapped_column(String(30), nullable=False)
    invoice_id: Mapped[int] = fk("sales_invoices.id", "fk_sales_returns_invoice", ondelete="RESTRICT")
    # Must equal the invoice's customer_id (app level)
    customer_id: Mapped[int] = fk("customers.id", "fk_sales_returns_customer")
    return_date: Mapped[date] = mapped_column(Date, nullable=False)
    return_value: Mapped[Decimal] = money()
    due_adjusted_amount: Mapped[Decimal] = money()
    refund_amount: Mapped[Decimal] = money()
    refund_method_id: Mapped[int | None] = fk("payment_methods.id", "fk_sales_returns_refund_method", nullable=True)
    note: Mapped[str | None] = mapped_column(Text)
    created_by: Mapped[int | None] = fk("users.id", "fk_sales_returns_created_by", nullable=True)

    invoice = relationship("SalesInvoice")
    customer = relationship("Customer")
    items = relationship("SalesReturnItem", back_populates="sales_return", cascade="all, delete-orphan", passive_deletes=True)


Index("ix_sales_returns_tenant_date", SalesReturn.tenant_id, SalesReturn.return_date.desc())


class SalesReturnItem(IdMixin, TimestampMixin, Base):
    __tablename__ = "sales_return_items"
    __table_args__ = (
        CheckConstraint("quantity > 0", name="ck_sales_return_items_quantity"),
        CheckConstraint("return_type IN ('restock', 'wastage')", name="ck_sales_return_items_type"),
    )

    tenant_id: Mapped[int] = tenant_fk("sales_return_items")
    return_id: Mapped[int] = fk("sales_returns.id", "fk_sales_return_items_return", ondelete="CASCADE")
    invoice_item_id: Mapped[int] = fk("sales_invoice_items.id", "fk_sales_return_items_invoice_item")
    product_id: Mapped[int] = fk("products.id", "fk_sales_return_items_product")
    quantity: Mapped[Decimal] = mapped_column(QUANTITY, nullable=False)
    return_type: Mapped[str] = mapped_column(String(20), nullable=False)
    return_value: Mapped[Decimal] = money(default=False)
    loss_amount: Mapped[Decimal] = money()  # equals purchase cost for Wastage; 0 for Restock

    sales_return = relationship("SalesReturn", back_populates="items")
    invoice_item = relationship("SalesInvoiceItem")
    product = relationship("Product")


Index("ix_sales_return_items_return", SalesReturnItem.return_id)
Index(
    "ix_sales_return_items_wastage",
    SalesReturnItem.tenant_id,
    SalesReturnItem.created_at.desc(),
    postgresql_where=SalesReturnItem.return_type == "wastage",
)
