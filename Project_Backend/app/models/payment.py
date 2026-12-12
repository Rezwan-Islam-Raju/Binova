from datetime import date
from decimal import Decimal

from sqlalchemy import CheckConstraint, Date, Index, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, IdMixin, TimestampMixin, fk, money, status_column, tenant_fk


class PaymentMethod(IdMixin, TimestampMixin, Base):
    __tablename__ = "payment_methods"
    __table_args__ = (CheckConstraint("status IN ('active', 'inactive')", name="ck_payment_methods_status"),)

    tenant_id: Mapped[int] = tenant_fk("payment_methods")
    name: Mapped[str] = mapped_column(String(50), nullable=False)  # Cash, bKash, Card...
    status: Mapped[str] = status_column()


Index("uq_payment_methods_tenant_name", PaymentMethod.tenant_id, func.lower(PaymentMethod.name), unique=True)


class CustomerPayment(IdMixin, TimestampMixin, Base):
    __tablename__ = "customer_payments"
    __table_args__ = (CheckConstraint("amount > 0", name="ck_customer_payments_amount"),)

    tenant_id: Mapped[int] = tenant_fk("customer_payments")
    invoice_id: Mapped[int] = fk("sales_invoices.id", "fk_customer_payments_invoice", ondelete="RESTRICT")
    # Must equal the invoice's customer_id (app level)
    customer_id: Mapped[int] = fk("customers.id", "fk_customer_payments_customer", ondelete="RESTRICT")
    payment_method_id: Mapped[int] = fk("payment_methods.id", "fk_customer_payments_method")
    amount: Mapped[Decimal] = money(default=False)
    payment_date: Mapped[date] = mapped_column(Date, nullable=False)
    note: Mapped[str | None] = mapped_column(Text)
    created_by: Mapped[int | None] = fk("users.id", "fk_customer_payments_created_by", nullable=True)

    invoice = relationship("SalesInvoice")
    customer = relationship("Customer")
    payment_method = relationship("PaymentMethod")


Index("ix_customer_payments_invoice", CustomerPayment.invoice_id)
Index("ix_customer_payments_customer_date", CustomerPayment.customer_id, CustomerPayment.payment_date.desc())
Index("ix_customer_payments_tenant_date", CustomerPayment.tenant_id, CustomerPayment.payment_date)
