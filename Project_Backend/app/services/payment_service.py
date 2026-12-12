"""Business logic for payments (Module 11).

Sprint 8: payment methods (CRUD, case-insensitive unique name, can't be deleted while in use)
Sprint 10: customer payments
  - Only on Completed / Returned invoices
  - The payment's customer = the invoice's customer
  - Not more than Due; not with an Inactive method
  - After every change, invoice Paid = sum of all payments (recalculated),
    then Due, payment status and customer totals
  - Invoice locked with `FOR UPDATE`: two simultaneous payments can't exceed Due
"""

from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.models import Customer, CustomerPayment, PaymentMethod, SalesInvoice, SalesReturn
from app.services import customer_service
from app.services.common import get_or_404
from app.utils.dates import today
from app.utils.money import money

DEFAULT_METHODS = ("Cash", "bKash", "Card")


def create_default_methods(db: Session, tenant_id: int) -> None:
    """At registration (does not commit)."""
    db.add_all(PaymentMethod(tenant_id=tenant_id, name=name) for name in DEFAULT_METHODS)


def _get(db: Session, tenant_id: int, method_id: int) -> PaymentMethod:
    return get_or_404(db, PaymentMethod, method_id, tenant_id, "Payment method")


def _ensure_name_free(db: Session, tenant_id: int, name: str, exclude_id: int | None = None) -> None:
    stmt = select(PaymentMethod.id).where(PaymentMethod.tenant_id == tenant_id, func.lower(PaymentMethod.name) == name.lower())
    if exclude_id is not None:
        stmt = stmt.where(PaymentMethod.id != exclude_id)
    if db.scalar(stmt) is not None:
        raise AppError(409, "name_taken", f'Payment method "{name}" already exists.')


def _commit(db: Session, name: str | None) -> None:
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise AppError(409, "name_taken", f'Payment method "{name}" already exists.') from exc


def list_methods(db: Session, tenant_id: int, status: str | None) -> list[PaymentMethod]:
    stmt = select(PaymentMethod).where(PaymentMethod.tenant_id == tenant_id)
    if status:
        stmt = stmt.where(PaymentMethod.status == status)
    return list(db.scalars(stmt.order_by(PaymentMethod.id)))


def create_method(db: Session, tenant_id: int, name: str) -> PaymentMethod:
    _ensure_name_free(db, tenant_id, name)
    method = PaymentMethod(tenant_id=tenant_id, name=name)
    db.add(method)
    _commit(db, name)
    db.refresh(method)
    return method


def update_method(db: Session, tenant_id: int, method_id: int, *, name: str | None, status: str | None) -> PaymentMethod:
    method = _get(db, tenant_id, method_id)
    if name is not None:
        _ensure_name_free(db, tenant_id, name, exclude_id=method.id)
        method.name = name
    if status is not None:
        method.status = status
    _commit(db, name)
    db.refresh(method)
    return method


def delete_method(db: Session, tenant_id: int, method_id: int) -> None:
    method = _get(db, tenant_id, method_id)
    used = (
        db.scalar(select(CustomerPayment.id).where(CustomerPayment.payment_method_id == method.id).limit(1)) is not None
        or db.scalar(select(SalesReturn.id).where(SalesReturn.refund_method_id == method.id).limit(1)) is not None
    )
    if used:
        raise AppError(409, "method_in_use", f'"{method.name}" has been used for payments. Mark it inactive instead.')
    db.delete(method)
    db.commit()


# ---------- Customer payments ----------

PAYABLE_STATUSES = ("completed", "returned")


@dataclass(frozen=True)
class PaymentView:
    payment: CustomerPayment
    method: PaymentMethod
    customer: Customer
    invoice: SalesInvoice


def _lock_invoice(db: Session, tenant_id: int, invoice_id: int) -> SalesInvoice:
    invoice = db.scalar(
        select(SalesInvoice)
        .where(SalesInvoice.id == invoice_id, SalesInvoice.tenant_id == tenant_id)
        .with_for_update()
        .execution_options(populate_existing=True)  # always the latest value from the database after the lock
    )
    if invoice is None:
        raise AppError(422, "invalid_reference", "Invoice not found.", {"field": "invoice_id"})
    if invoice.status not in PAYABLE_STATUSES:
        raise AppError(409, "invoice_not_payable", "Payments can be taken only on completed or returned invoices. Complete the draft first.")
    return invoice


def _active_method(db: Session, tenant_id: int, method_id: int) -> PaymentMethod:
    method = db.get(PaymentMethod, method_id)
    if method is None or method.tenant_id != tenant_id:
        raise AppError(422, "invalid_reference", "Payment method not found.", {"field": "payment_method_id"})
    if method.status != "active":
        raise AppError(422, "method_inactive", f'"{method.name}" is inactive.', {"field": "payment_method_id"})
    return method


def _sync_invoice(db: Session, invoice: SalesInvoice) -> None:
    """Paid = sum of all payments -> Due & status -> customer totals (does not commit)."""
    from app.services.invoice_service import refresh_amounts  # avoid circular import

    db.flush()
    invoice.paid_amount = db.scalar(
        select(func.coalesce(func.sum(CustomerPayment.amount), 0)).where(CustomerPayment.invoice_id == invoice.id)
    )
    refresh_amounts(invoice)
    db.flush()
    customer_service.recalculate_totals(db, invoice.customer_id)


def _ensure_within_due(invoice: SalesInvoice, amount: Decimal, already_counted: Decimal = Decimal("0")) -> None:
    """already_counted: on update, the payment's old amount (subtracted back so it's excluded from the calculation)."""
    available = invoice.due_amount + already_counted
    if amount > available:
        raise AppError(422, "amount_exceeds_due", f"Amount is more than the due ({available}).", {"due": str(available)})


def _view(db: Session, payment: CustomerPayment) -> PaymentView:
    db.refresh(payment)  # response always reflects what was saved to the database
    return PaymentView(
        payment,
        db.get(PaymentMethod, payment.payment_method_id),
        db.get(Customer, payment.customer_id),
        db.get(SalesInvoice, payment.invoice_id),
    )


def _run(db: Session, work: Any) -> Any:
    try:
        result = work()
        db.commit()
        return result
    except Exception:
        db.rollback()
        raise


def create_payment(db: Session, user_id: int, tenant_id: int, data: Any) -> PaymentView:
    def work() -> CustomerPayment:
        invoice = _lock_invoice(db, tenant_id, data.invoice_id)
        if data.customer_id is not None and data.customer_id != invoice.customer_id:
            raise AppError(422, "customer_mismatch", "This invoice belongs to another customer.", {"field": "customer_id"})
        method = _active_method(db, tenant_id, data.payment_method_id)
        _ensure_within_due(invoice, data.amount)
        payment = CustomerPayment(
            tenant_id=tenant_id,
            invoice_id=invoice.id,
            customer_id=invoice.customer_id,
            payment_method_id=method.id,
            amount=money(data.amount),
            payment_date=data.payment_date or today(),
            note=data.note,
            created_by=user_id,
        )
        db.add(payment)
        _sync_invoice(db, invoice)
        return payment

    payment = _run(db, work)
    return _view(db, payment)


def _get_payment(db: Session, tenant_id: int, payment_id: int) -> CustomerPayment:
    return get_or_404(db, CustomerPayment, payment_id, tenant_id, "Payment")


def get_payment(db: Session, tenant_id: int, payment_id: int) -> PaymentView:
    return _view(db, _get_payment(db, tenant_id, payment_id))


def update_payment(db: Session, tenant_id: int, payment_id: int, changes: dict[str, Any]) -> PaymentView:
    def work() -> CustomerPayment:
        payment = _get_payment(db, tenant_id, payment_id)
        invoice = _lock_invoice(db, tenant_id, payment.invoice_id)
        if changes.get("payment_method_id") is not None:
            payment.payment_method_id = _active_method(db, tenant_id, changes["payment_method_id"]).id
        if changes.get("amount") is not None:
            _ensure_within_due(invoice, changes["amount"], already_counted=payment.amount)
            payment.amount = money(changes["amount"])
        if changes.get("payment_date") is not None:
            payment.payment_date = changes["payment_date"]
        if "note" in changes:
            payment.note = changes["note"]
        _sync_invoice(db, invoice)
        return payment

    payment = _run(db, work)
    return _view(db, payment)


def delete_payment(db: Session, tenant_id: int, payment_id: int) -> None:
    def work() -> None:
        payment = _get_payment(db, tenant_id, payment_id)
        invoice = _lock_invoice(db, tenant_id, payment.invoice_id)
        db.delete(payment)
        _sync_invoice(db, invoice)

    _run(db, work)


def list_payments(
    db: Session,
    tenant_id: int,
    *,
    page: int,
    per_page: int,
    customer_id: int | None,
    invoice_id: int | None,
    method_id: int | None,
    date_from: date | None,
    date_to: date | None,
) -> tuple[list[PaymentView], dict[str, int]]:
    stmt = (
        select(CustomerPayment, PaymentMethod, Customer, SalesInvoice)
        .join(PaymentMethod, PaymentMethod.id == CustomerPayment.payment_method_id)
        .join(Customer, Customer.id == CustomerPayment.customer_id)
        .join(SalesInvoice, SalesInvoice.id == CustomerPayment.invoice_id)
        .where(CustomerPayment.tenant_id == tenant_id)
    )
    if customer_id is not None:
        stmt = stmt.where(CustomerPayment.customer_id == customer_id)
    if invoice_id is not None:
        stmt = stmt.where(CustomerPayment.invoice_id == invoice_id)
    if method_id is not None:
        stmt = stmt.where(CustomerPayment.payment_method_id == method_id)
    if date_from is not None:
        stmt = stmt.where(CustomerPayment.payment_date >= date_from)
    if date_to is not None:
        stmt = stmt.where(CustomerPayment.payment_date <= date_to)
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.execute(
        stmt.order_by(CustomerPayment.payment_date.desc(), CustomerPayment.id.desc()).limit(per_page).offset((page - 1) * per_page)
    ).all()
    meta = {"page": page, "per_page": per_page, "total": total, "last_page": max(1, -(-total // per_page))}
    return [PaymentView(*row) for row in rows], meta
