from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import CheckConstraint, Date, DateTime, Index, String, Text, UniqueConstraint, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import PERCENT, QUANTITY, Base, IdMixin, TimestampMixin, fk, money, tenant_fk


class SalesInvoice(IdMixin, TimestampMixin, Base):
    __tablename__ = "sales_invoices"
    __table_args__ = (
        UniqueConstraint("tenant_id", "invoice_no", name="uq_sales_invoices_tenant_no"),
        CheckConstraint("status IN ('draft', 'completed', 'returned')", name="ck_sales_invoices_status"),
        CheckConstraint(
            "payment_status IN ('unpaid', 'partial', 'paid', 'settled')", name="ck_sales_invoices_payment_status"
        ),
    )

    tenant_id: Mapped[int] = tenant_fk("sales_invoices")
    invoice_no: Mapped[str] = mapped_column(String(30), nullable=False)
    customer_id: Mapped[int] = fk("customers.id", "fk_sales_invoices_customer", ondelete="RESTRICT")
    invoice_date: Mapped[date] = mapped_column(Date, nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False, server_default="draft")
    payment_status: Mapped[str] = mapped_column(String(20), nullable=False, server_default="unpaid")
    sub_total: Mapped[Decimal] = money()
    invoice_discount_amount: Mapped[Decimal] = money()
    taxable_amount: Mapped[Decimal] = money()  # sub_total − invoice_discount_amount
    vat_rate: Mapped[Decimal] = mapped_column(PERCENT, nullable=False, server_default=text("0"))  # VAT rate % at creation time
    vat_amount: Mapped[Decimal] = money()  # taxable_amount × vat_rate ÷ 100
    grand_total: Mapped[Decimal] = money()  # taxable_amount + vat_amount
    paid_amount: Mapped[Decimal] = money()
    return_amount: Mapped[Decimal] = money()
    refund_amount: Mapped[Decimal] = money()
    due_amount: Mapped[Decimal] = money()  # grand_total − return_amount − (paid_amount − refund_amount)
    note: Mapped[str | None] = mapped_column(Text)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_by: Mapped[int | None] = fk("users.id", "fk_sales_invoices_created_by", nullable=True)

    customer = relationship("Customer")
    items = relationship(
        "SalesInvoiceItem", back_populates="invoice", cascade="all, delete-orphan", passive_deletes=True
    )


Index(
    "ix_sales_invoices_tenant_date", SalesInvoice.tenant_id, SalesInvoice.invoice_date.desc(), SalesInvoice.id.desc()
)
Index("ix_sales_invoices_tenant_status_date", SalesInvoice.tenant_id, SalesInvoice.status, SalesInvoice.invoice_date)
Index("ix_sales_invoices_customer_date", SalesInvoice.customer_id, SalesInvoice.invoice_date.desc())


class SalesInvoiceItem(IdMixin, TimestampMixin, Base):
    __tablename__ = "sales_invoice_items"
    __table_args__ = (
        CheckConstraint("quantity > 0", name="ck_sales_invoice_items_quantity"),
        CheckConstraint("unit_price >= 0", name="ck_sales_invoice_items_unit_price"),
        CheckConstraint(
            "returned_quantity >= 0 AND returned_quantity <= quantity", name="ck_sales_invoice_items_returned"
        ),
    )

    tenant_id: Mapped[int] = tenant_fk("sales_invoice_items")
    invoice_id: Mapped[int] = fk("sales_invoices.id", "fk_sales_invoice_items_invoice", ondelete="CASCADE")
    # If there's sales history, this will block deleting the product
    product_id: Mapped[int] = fk("products.id", "fk_sales_invoice_items_product", ondelete="RESTRICT")
    quantity: Mapped[Decimal] = mapped_column(QUANTITY, nullable=False)
    unit_price: Mapped[Decimal] = money(default=False)
    line_gross: Mapped[Decimal] = money(default=False)  # quantity × unit_price
    line_discount_amount: Mapped[Decimal] = money()
    line_total: Mapped[Decimal] = money(default=False)  # line_gross − line_discount_amount
    returned_quantity: Mapped[Decimal] = mapped_column(QUANTITY, nullable=False, server_default=text("0"))

    invoice = relationship("SalesInvoice", back_populates="items")
    product = relationship("Product")
    allocations = relationship(
        "InvoiceItemStockAllocation", back_populates="invoice_item", cascade="all, delete-orphan", passive_deletes=True
    )


Index("ix_sales_invoice_items_invoice", SalesInvoiceItem.invoice_id)
Index("ix_sales_invoice_items_product", SalesInvoiceItem.product_id)


class InvoiceItemStockAllocation(IdMixin, TimestampMixin, Base):
    """FIFO: which quantity of which layer went into which invoice line, at what cost.
    Many-to-many link between sales_invoice_items and stock_layers."""

    __tablename__ = "invoice_item_stock_allocations"
    __table_args__ = (
        CheckConstraint("quantity > 0", name="ck_allocations_quantity"),
        CheckConstraint("returned_quantity >= 0 AND returned_quantity <= quantity", name="ck_allocations_returned"),
    )

    tenant_id: Mapped[int] = tenant_fk("allocations")
    invoice_item_id: Mapped[int] = fk("sales_invoice_items.id", "fk_allocations_invoice_item", ondelete="CASCADE")
    stock_layer_id: Mapped[int] = fk("stock_layers.id", "fk_allocations_stock_layer", ondelete="RESTRICT")
    quantity: Mapped[Decimal] = mapped_column(QUANTITY, nullable=False)
    unit_cost: Mapped[Decimal] = money(default=False)  # copy of the layer's purchase_unit_cost (COGS)
    returned_quantity: Mapped[Decimal] = mapped_column(QUANTITY, nullable=False, server_default=text("0"))

    invoice_item = relationship("SalesInvoiceItem", back_populates="allocations")
    stock_layer = relationship("StockLayer")


Index("ix_allocations_invoice_item", InvoiceItemStockAllocation.invoice_item_id)
