"""Business logic for customers (Module 9).

Rules:
- Phone number is unique per tenant (can be left empty)
- Can't delete the Walk-in Customer or a customer that has invoices
- Total Sale / Paid / Due are calculated by the system itself: recalculate_totals() is the only place.
  Invoice completion, payments and returns all call this.
"""

from decimal import Decimal

from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.models import Customer, CustomerPayment, PaymentMethod, SalesInvoice
from app.services.common import get_or_404, paginate

# Draft invoices are not counted
COUNTED_STATUSES = ("completed", "returned")


def _get(db: Session, tenant_id: int, customer_id: int) -> Customer:
    return get_or_404(db, Customer, customer_id, tenant_id, "Customer")


def _ensure_phone_free(db: Session, tenant_id: int, phone: str | None, exclude_id: int | None = None) -> None:
    if not phone:
        return
    stmt = select(Customer.id).where(Customer.tenant_id == tenant_id, Customer.phone == phone)
    if exclude_id is not None:
        stmt = stmt.where(Customer.id != exclude_id)
    if db.scalar(stmt) is not None:
        raise AppError(409, "phone_taken", f"A customer with phone {phone} already exists.")


def _commit(db: Session, phone: str | None) -> None:
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise AppError(409, "phone_taken", f"A customer with phone {phone} already exists.") from exc


# ---------- Calculations ----------


def recalculate_totals(db: Session, customer_id: int) -> Customer:
    """Recalculate from invoices (does not commit; the caller commits).

    total_sale = Σ (grand_total − return_amount)
    total_paid = Σ (paid_amount − refund_amount)
    total_due  = Σ due_amount              (= total_sale − total_paid)
    Only Completed and Returned invoices.
    """
    customer = db.scalar(select(Customer).where(Customer.id == customer_id).with_for_update())
    if customer is None:
        raise AppError(404, "not_found", "Customer not found.")
    zero = Decimal("0")
    sale, paid, due = db.execute(
        select(
            func.coalesce(func.sum(SalesInvoice.grand_total - SalesInvoice.return_amount), zero),
            func.coalesce(func.sum(SalesInvoice.paid_amount - SalesInvoice.refund_amount), zero),
            func.coalesce(func.sum(SalesInvoice.due_amount), zero),
        ).where(SalesInvoice.customer_id == customer_id, SalesInvoice.status.in_(COUNTED_STATUSES))
    ).one()
    customer.total_sale, customer.total_paid, customer.total_due = sale, paid, due
    db.flush()
    return customer


# ---------- List and view ----------


def list_customers(db: Session, tenant_id: int, *, page: int, per_page: int, search: str | None) -> tuple[list[Customer], dict[str, int]]:
    stmt = select(Customer).where(Customer.tenant_id == tenant_id)
    if search:
        pattern = f"%{search.lower()}%"
        stmt = stmt.where(or_(func.lower(Customer.name).like(pattern), Customer.phone.like(f"%{search}%")))
    # Walk-in first, then by name
    return paginate(db, stmt.order_by(Customer.is_walk_in.desc(), func.lower(Customer.name), Customer.id), page=page, per_page=per_page)


def list_due_customers(db: Session, tenant_id: int, *, page: int, per_page: int) -> tuple[list[Customer], dict[str, int]]:
    stmt = select(Customer).where(Customer.tenant_id == tenant_id, Customer.total_due > 0)
    return paginate(db, stmt.order_by(Customer.total_due.desc(), Customer.id), page=page, per_page=per_page)


def get_customer(db: Session, tenant_id: int, customer_id: int) -> Customer:
    return _get(db, tenant_id, customer_id)


def get_walk_in(db: Session, tenant_id: int) -> Customer:
    customer = db.scalar(select(Customer).where(Customer.tenant_id == tenant_id, Customer.is_walk_in.is_(True)))
    if customer is None:
        raise AppError(404, "not_found", "Walk-in customer not found.")
    return customer


# ---------- Create, update, delete ----------


def create_customer(db: Session, tenant_id: int, *, name: str, phone: str | None) -> Customer:
    _ensure_phone_free(db, tenant_id, phone)
    customer = Customer(tenant_id=tenant_id, name=name, phone=phone)
    db.add(customer)
    _commit(db, phone)
    db.refresh(customer)
    return customer


def update_customer(db: Session, tenant_id: int, customer_id: int, changes: dict) -> Customer:
    customer = _get(db, tenant_id, customer_id)
    if changes.get("name") is None:
        changes.pop("name", None)
    if "phone" in changes:
        _ensure_phone_free(db, tenant_id, changes["phone"], exclude_id=customer.id)
    for field, value in changes.items():
        setattr(customer, field, value)
    _commit(db, changes.get("phone"))
    db.refresh(customer)
    return customer


def delete_customer(db: Session, tenant_id: int, customer_id: int) -> None:
    customer = _get(db, tenant_id, customer_id)
    if customer.is_walk_in:
        raise AppError(409, "walk_in_customer", "The walk-in customer can't be deleted.")
    if db.scalar(select(SalesInvoice.id).where(SalesInvoice.customer_id == customer.id).limit(1)) is not None:
        raise AppError(409, "customer_has_invoices", f'"{customer.name}" has invoices and can\'t be deleted.')
    db.delete(customer)
    db.commit()


# ---------- Customer invoices and payments ----------


def customer_invoices(db: Session, tenant_id: int, customer_id: int, *, page: int, per_page: int) -> tuple[list[SalesInvoice], dict[str, int]]:
    customer = _get(db, tenant_id, customer_id)
    stmt = select(SalesInvoice).where(SalesInvoice.customer_id == customer.id)
    return paginate(db, stmt.order_by(SalesInvoice.invoice_date.desc(), SalesInvoice.id.desc()), page=page, per_page=per_page)


def customer_payments(db: Session, tenant_id: int, customer_id: int, *, page: int, per_page: int) -> tuple[list[dict], dict[str, int]]:
    """Customer payment history, newest first."""
    customer = _get(db, tenant_id, customer_id)
    base = (
        select(CustomerPayment, SalesInvoice.invoice_no, PaymentMethod.name)
        .join(SalesInvoice, SalesInvoice.id == CustomerPayment.invoice_id)
        .join(PaymentMethod, PaymentMethod.id == CustomerPayment.payment_method_id)
        .where(CustomerPayment.customer_id == customer.id)
    )
    total = db.scalar(select(func.count()).select_from(base.subquery())) or 0
    rows = db.execute(
        base.order_by(CustomerPayment.payment_date.desc(), CustomerPayment.id.desc()).limit(per_page).offset((page - 1) * per_page)
    ).all()
    items = [
        {
            "id": p.id,
            "invoice_id": p.invoice_id,
            "invoice_no": invoice_no,
            "amount": p.amount,
            "payment_method": method,
            "payment_date": p.payment_date,
            "note": p.note,
        }
        for p, invoice_no, method in rows
    ]
    return items, {"page": page, "per_page": per_page, "total": total, "last_page": max(1, -(-total // per_page))}
