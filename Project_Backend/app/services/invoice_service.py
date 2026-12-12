"""Business logic for sales invoices (Module 10).

Calculations (per the feature plan, single place: calculate()):
    line_gross     = quantity × unit_price
    line_total     = line_gross − line_discount_amount
    sub_total      = Σ line_total
    taxable_amount = sub_total − invoice_discount_amount
    vat_amount     = taxable_amount × vat_rate ÷ 100
    grand_total    = taxable_amount + vat_amount
    due_amount     = grand_total − return_amount − (paid_amount − refund_amount)

Rules:
- Invoices are always created as Draft; Edit / Delete only in Draft
- Complete: in one transaction, FIFO allocation -> allocation records -> status completed -> customer totals.
  If any line has insufficient stock, everything is rolled back; nothing changes
- vat_rate is copied from business settings at creation time; later settings changes don't affect old invoices
"""

from dataclasses import dataclass
from datetime import date, datetime, timezone
from decimal import Decimal
from typing import Any

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.core.errors import AppError
from app.models import (
    BusinessSettings,
    Customer,
    CustomerPayment,
    InvoiceItemStockAllocation,
    PaymentMethod,
    Product,
    SalesInvoice,
    SalesInvoiceItem,
)
from app.services import customer_service, stock_service
from app.services.common import get_or_404, next_code
from app.utils.dates import today
from app.utils.money import ZERO, money

INVOICE_PREFIX = "INV-"


# ---------- Calculations ----------


@dataclass(frozen=True)
class LineInput:
    product_id: int
    quantity: Decimal
    unit_price: Decimal
    line_discount_amount: Decimal


@dataclass(frozen=True)
class LineCalc:
    product_id: int
    quantity: Decimal
    unit_price: Decimal
    line_gross: Decimal
    line_discount_amount: Decimal
    line_total: Decimal


@dataclass(frozen=True)
class Totals:
    lines: list[LineCalc]
    sub_total: Decimal
    invoice_discount_amount: Decimal
    taxable_amount: Decimal
    vat_rate: Decimal
    vat_amount: Decimal
    grand_total: Decimal


def calculate(lines: list[LineInput], invoice_discount: Decimal, vat_rate: Decimal) -> Totals:
    """All invoice calculations. A discount can never exceed its own amount."""
    calculated = []
    for index, line in enumerate(lines):
        gross = money(line.quantity * line.unit_price)
        discount = money(line.line_discount_amount)
        if discount > gross:
            raise AppError(422, "discount_too_large", "Line discount can't be more than the line amount.", {"line": index})
        calculated.append(LineCalc(line.product_id, line.quantity, money(line.unit_price), gross, discount, gross - discount))

    sub_total = sum((line.line_total for line in calculated), ZERO)
    invoice_discount = money(invoice_discount)
    if invoice_discount > sub_total:
        raise AppError(422, "discount_too_large", "Invoice discount can't be more than the sub total.", {"field": "invoice_discount_amount"})
    taxable = sub_total - invoice_discount
    vat_amount = money(taxable * vat_rate / Decimal("100"))
    return Totals(calculated, sub_total, invoice_discount, taxable, vat_rate, vat_amount, taxable + vat_amount)


def due_amount(invoice: SalesInvoice) -> Decimal:
    return invoice.grand_total - invoice.return_amount - (invoice.paid_amount - invoice.refund_amount)


def payment_status_for(invoice: SalesInvoice) -> str:
    """Unpaid → Partial → Paid; Settled once the balance is cleared after returns / refunds."""
    if invoice.due_amount <= 0:
        return "settled" if (invoice.return_amount > 0 or invoice.refund_amount > 0) else "paid"
    if invoice.paid_amount - invoice.refund_amount > 0:
        return "partial"
    return "unpaid"


def refresh_amounts(invoice: SalesInvoice) -> None:
    """Recalculate Due and payment status (called by payments and returns)."""
    invoice.due_amount = due_amount(invoice)
    invoice.payment_status = payment_status_for(invoice)


def _vat_rate(db: Session, tenant_id: int) -> Decimal:
    rate = db.scalar(select(BusinessSettings.vat_percentage).where(BusinessSettings.tenant_id == tenant_id))
    return rate if rate is not None else ZERO


def _resolve_lines(db: Session, tenant_id: int, lines: list[Any]) -> list[LineInput]:
    """Validate products (own tenant, Active) and use the product's Sales Price if no price is given."""
    resolved = []
    for index, line in enumerate(lines):
        product = db.get(Product, line.product_id)
        if product is None or product.tenant_id != tenant_id:
            raise AppError(422, "invalid_reference", "Product not found.", {"line": index, "product_id": line.product_id})
        if product.status != "active":
            raise AppError(422, "product_inactive", f'"{product.name}" is inactive and can\'t be sold.', {"line": index})
        price = line.unit_price if line.unit_price is not None else product.sales_price
        resolved.append(LineInput(product.id, line.quantity, price, line.line_discount_amount))
    return resolved


def preview(db: Session, tenant_id: int, lines: list[Any], invoice_discount: Decimal) -> Totals:
    """Calculate without saving anything (the frontend must not calculate on its own)."""
    return calculate(_resolve_lines(db, tenant_id, lines), invoice_discount, _vat_rate(db, tenant_id))


# ---------- Reads ----------


def _get(db: Session, tenant_id: int, invoice_id: int, *, lock: bool = False) -> SalesInvoice:
    if lock:
        invoice = db.scalar(
            select(SalesInvoice)
            .where(SalesInvoice.id == invoice_id, SalesInvoice.tenant_id == tenant_id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )
        if invoice is None:
            raise AppError(404, "not_found", "Invoice not found.")
        return invoice
    return get_or_404(db, SalesInvoice, invoice_id, tenant_id, "Invoice")


@dataclass(frozen=True)
class InvoiceView:
    invoice: SalesInvoice
    customer: Customer
    items: list[SalesInvoiceItem]
    item_costs: dict[int, Decimal]
    payments: list[tuple[CustomerPayment, str]]


def get_invoice(db: Session, tenant_id: int, invoice_id: int) -> InvoiceView:
    invoice = _get(db, tenant_id, invoice_id)
    db.refresh(invoice)
    items = list(
        db.scalars(
            select(SalesInvoiceItem)
            .where(SalesInvoiceItem.invoice_id == invoice.id)
            .options(selectinload(SalesInvoiceItem.product))
            .order_by(SalesInvoiceItem.id)
        )
    )
    costs = dict(
        db.execute(
            select(InvoiceItemStockAllocation.invoice_item_id, func.sum(InvoiceItemStockAllocation.quantity * InvoiceItemStockAllocation.unit_cost))
            .where(InvoiceItemStockAllocation.invoice_item_id.in_([i.id for i in items]))
            .group_by(InvoiceItemStockAllocation.invoice_item_id)
        ).all()
    )
    payments = list(
        db.execute(
            select(CustomerPayment, PaymentMethod.name)
            .join(PaymentMethod, PaymentMethod.id == CustomerPayment.payment_method_id)
            .where(CustomerPayment.invoice_id == invoice.id)
            .order_by(CustomerPayment.payment_date, CustomerPayment.id)
        ).all()
    )
    return InvoiceView(invoice, db.get(Customer, invoice.customer_id), items, {k: money(v) for k, v in costs.items()}, payments)


def list_invoices(
    db: Session,
    tenant_id: int,
    *,
    page: int,
    per_page: int,
    search: str | None,
    status: str | None,
    payment_status: str | None,
    customer_id: int | None,
    date_from: date | None,
    date_to: date | None,
) -> tuple[list[tuple[SalesInvoice, Customer]], dict[str, int]]:
    stmt = (
        select(SalesInvoice, Customer)
        .join(Customer, Customer.id == SalesInvoice.customer_id)
        .where(SalesInvoice.tenant_id == tenant_id)
    )
    if search:
        pattern = f"%{search.lower()}%"
        stmt = stmt.where(or_(func.lower(SalesInvoice.invoice_no).like(pattern), func.lower(Customer.name).like(pattern)))
    if status:
        stmt = stmt.where(SalesInvoice.status == status)
    if payment_status:
        stmt = stmt.where(SalesInvoice.payment_status == payment_status)
    if customer_id is not None:
        stmt = stmt.where(SalesInvoice.customer_id == customer_id)
    if date_from is not None:
        stmt = stmt.where(SalesInvoice.invoice_date >= date_from)
    if date_to is not None:
        stmt = stmt.where(SalesInvoice.invoice_date <= date_to)

    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.execute(stmt.order_by(SalesInvoice.invoice_date.desc(), SalesInvoice.id.desc()).limit(per_page).offset((page - 1) * per_page)).all()
    return [(inv, cust) for inv, cust in rows], {"page": page, "per_page": per_page, "total": total, "last_page": max(1, -(-total // per_page))}


# ---------- Create / update / delete Draft ----------


def _customer(db: Session, tenant_id: int, customer_id: int | None) -> Customer:
    if customer_id is None:
        return customer_service.get_walk_in(db, tenant_id)
    customer = db.get(Customer, customer_id)
    if customer is None or customer.tenant_id != tenant_id:
        raise AppError(422, "invalid_reference", "Customer not found.", {"field": "customer_id"})
    return customer


def _apply(db: Session, invoice: SalesInvoice, tenant_id: int, data: Any) -> None:
    """Apply customer, date, note, lines and all calculations to the invoice."""
    customer = _customer(db, tenant_id, data.customer_id)
    totals = calculate(_resolve_lines(db, tenant_id, data.lines), data.invoice_discount_amount, invoice.vat_rate)

    invoice.customer_id = customer.id
    invoice.invoice_date = data.invoice_date or today()
    invoice.note = data.note
    invoice.sub_total = totals.sub_total
    invoice.invoice_discount_amount = totals.invoice_discount_amount
    invoice.taxable_amount = totals.taxable_amount
    invoice.vat_amount = totals.vat_amount
    invoice.grand_total = totals.grand_total
    refresh_amounts(invoice)

    invoice.items.clear()
    db.flush()
    for line in totals.lines:
        invoice.items.append(
            SalesInvoiceItem(
                tenant_id=tenant_id,
                product_id=line.product_id,
                quantity=line.quantity,
                unit_price=line.unit_price,
                line_gross=line.line_gross,
                line_discount_amount=line.line_discount_amount,
                line_total=line.line_total,
            )
        )


def create_draft(db: Session, user_id: int, tenant_id: int, data: Any) -> InvoiceView:
    invoice = SalesInvoice(
        tenant_id=tenant_id,
        invoice_no=next_code(db, tenant_id, SalesInvoice.invoice_no, INVOICE_PREFIX),
        vat_rate=_vat_rate(db, tenant_id),
        status="draft",
        created_by=user_id,
        paid_amount=ZERO,
        return_amount=ZERO,
        refund_amount=ZERO,
    )
    try:
        _apply(db, invoice, tenant_id, data)
        db.add(invoice)
        db.commit()
    except Exception:
        db.rollback()
        raise
    return get_invoice(db, tenant_id, invoice.id)


def _ensure_draft(invoice: SalesInvoice, action: str) -> None:
    if invoice.status != "draft":
        raise AppError(409, "invoice_not_draft", f"Only draft invoices can be {action}. This one is {invoice.status}.")


def update_draft(db: Session, tenant_id: int, invoice_id: int, data: Any) -> InvoiceView:
    invoice = _get(db, tenant_id, invoice_id, lock=True)
    _ensure_draft(invoice, "edited")
    try:
        _apply(db, invoice, tenant_id, data)
        db.commit()
    except Exception:
        db.rollback()
        raise
    return get_invoice(db, tenant_id, invoice.id)


def delete_draft(db: Session, tenant_id: int, invoice_id: int) -> None:
    invoice = _get(db, tenant_id, invoice_id, lock=True)
    _ensure_draft(invoice, "deleted")
    db.delete(invoice)
    db.commit()


# ---------- Complete ----------


def complete(db: Session, tenant_id: int, invoice_id: int) -> InvoiceView:
    """Draft → Completed in a single transaction. If any step fails, nothing changes."""
    try:
        invoice = _get(db, tenant_id, invoice_id, lock=True)
        _ensure_draft(invoice, "completed")
        items = list(db.scalars(select(SalesInvoiceItem).where(SalesInvoiceItem.invoice_id == invoice.id).order_by(SalesInvoiceItem.id)))
        if not items:
            raise AppError(422, "invoice_empty", "Add at least one product before completing the invoice.")

        for item in items:
            product = db.get(Product, item.product_id)
            if product is None or product.status != "active":
                raise AppError(422, "product_inactive", "An inactive product can't be sold.", {"product_id": item.product_id})
            for allocation in stock_service.allocate_fifo(db, tenant_id, item.product_id, item.quantity):
                db.add(
                    InvoiceItemStockAllocation(
                        tenant_id=tenant_id,
                        invoice_item_id=item.id,
                        stock_layer_id=allocation.stock_layer_id,
                        quantity=allocation.quantity,
                        unit_cost=allocation.unit_cost,
                    )
                )

        invoice.status = "completed"
        invoice.completed_at = datetime.now(timezone.utc)
        refresh_amounts(invoice)
        db.flush()
        customer_service.recalculate_totals(db, invoice.customer_id)
        db.commit()
    except Exception:
        db.rollback()
        raise
    return get_invoice(db, tenant_id, invoice_id)


# ---------- PDF ----------


def pdf_data(db: Session, tenant_id: int, invoice_id: int) -> tuple[InvoiceView, BusinessSettings]:
    view = get_invoice(db, tenant_id, invoice_id)
    settings = db.scalar(select(BusinessSettings).where(BusinessSettings.tenant_id == tenant_id))
    if settings is None:
        raise AppError(404, "not_found", "Business settings not found.")
    return view, settings
