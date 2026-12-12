"""Business logic for sales returns and wastage (Module 12).

Rules:
- Only on Completed / Returned invoices; the total returned per line can't exceed the sold quantity
- Return value = what the customer actually paid for that quantity:
      line_total × (returned ÷ sold) × (grand_total ÷ sub_total)
  i.e. line discount, invoice discount and VAT proportionally.
  A full-invoice return makes the total return exactly equal to Grand Total (rounding pennies reconciled on the last line)
- Each item is either Restock or Wastage:
    Restock → returned to the same FIFO layer it was sold from
    Wastage → not back to stock; loss = allocation unit_cost × quantity (actual purchase cost)
- Money: deducted from Due first; any excess becomes a Refund (then refund_method is required)
- When all lines are fully returned, the invoice becomes "returned"
- Single transaction: if anything fails, nothing changes
"""

from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.models import (
    Customer,
    InvoiceItemStockAllocation,
    PaymentMethod,
    Product,
    SalesInvoice,
    SalesInvoiceItem,
    SalesReturn,
    SalesReturnItem,
)
from app.services import customer_service, stock_service
from app.services.common import get_or_404, next_code
from app.services.invoice_service import refresh_amounts
from app.utils.dates import today
from app.utils.money import ZERO, money

RETURN_PREFIX = "RET-"
RETURNABLE_STATUSES = ("completed", "returned")


# ---------- Calculations ----------


def _unit_value(invoice: SalesInvoice, item: SalesInvoiceItem) -> Decimal:
    """Return value per unit (unrounded)."""
    if invoice.sub_total <= 0 or item.quantity <= 0:
        return Decimal("0")
    return (item.line_total / item.quantity) * (invoice.grand_total / invoice.sub_total)


def _lock_invoice(db: Session, tenant_id: int, invoice_id: int, *, lock: bool = True) -> SalesInvoice:
    stmt = select(SalesInvoice).where(SalesInvoice.id == invoice_id, SalesInvoice.tenant_id == tenant_id)
    if lock:
        stmt = stmt.with_for_update().execution_options(populate_existing=True)
    invoice = db.scalar(stmt)
    if invoice is None:
        raise AppError(422, "invalid_reference", "Invoice not found.", {"field": "invoice_id"})
    if invoice.status not in RETURNABLE_STATUSES:
        raise AppError(409, "invoice_not_returnable", "Only completed invoices can have returns.")
    return invoice


def _items(db: Session, invoice_id: int, *, lock: bool = False) -> list[SalesInvoiceItem]:
    stmt = select(SalesInvoiceItem).where(SalesInvoiceItem.invoice_id == invoice_id).order_by(SalesInvoiceItem.id)
    if lock:
        stmt = stmt.with_for_update().execution_options(populate_existing=True)
    return list(db.scalars(stmt))


# ---------- Returnable items ----------


def returnable_items(db: Session, tenant_id: int, invoice_id: int) -> tuple[SalesInvoice, list[tuple[SalesInvoiceItem, Product, Decimal]]]:
    invoice = get_or_404(db, SalesInvoice, invoice_id, tenant_id, "Invoice")
    rows = []
    for item in _items(db, invoice.id):
        rows.append((item, db.get(Product, item.product_id), money(_unit_value(invoice, item))))
    return invoice, rows


# ---------- Creating a return ----------


def _check_lines(items: dict[int, SalesInvoiceItem], lines: list[Any]) -> None:
    seen: set[int] = set()
    for index, line in enumerate(lines):
        item = items.get(line.invoice_item_id)
        if item is None:
            raise AppError(422, "invalid_reference", "This line is not on the invoice.", {"line": index})
        if item.id in seen:
            raise AppError(422, "duplicate_line", "Each invoice line can appear only once in a return.", {"line": index})
        seen.add(item.id)
        returnable = item.quantity - item.returned_quantity
        if line.quantity > returnable:
            raise AppError(422, "quantity_exceeds_returnable", f"Only {returnable} can be returned for this line.",
                           {"line": index, "returnable": str(returnable)})


@dataclass(frozen=True)
class MoneySplit:
    values: list[Decimal]  # return value per line, in the order of lines
    total: Decimal
    due_adjusted: Decimal
    refund: Decimal
    fully_returned: bool


def _split(invoice: SalesInvoice, items: dict[int, SalesInvoiceItem], lines: list[Any]) -> MoneySplit:
    """Return money: per-line values, how much off Due, how much Refund. preview and create use the same calculation."""
    values = [money(_unit_value(invoice, items[line.invoice_item_id]) * line.quantity) for line in lines]
    taking = {line.invoice_item_id: line.quantity for line in lines}
    fully_returned = all(i.returned_quantity + taking.get(i.id, ZERO) >= i.quantity for i in items.values())
    if fully_returned and values:
        # Reconcile rounding pennies: for a full return, total return = Grand Total
        values[-1] += invoice.grand_total - (invoice.return_amount + sum(values, ZERO))
    total = sum(values, ZERO)
    due_adjusted = min(total, max(invoice.due_amount, ZERO))
    return MoneySplit(values, total, due_adjusted, total - due_adjusted, fully_returned)


def preview(db: Session, tenant_id: int, data: Any) -> MoneySplit:
    """Return calculation without changing anything (for the return summary screen)."""
    invoice = _lock_invoice(db, tenant_id, data.invoice_id, lock=False)
    items = {item.id: item for item in _items(db, invoice.id)}
    _check_lines(items, data.items)
    return _split(invoice, items, data.items)


def _take_allocations(db: Session, tenant_id: int, item: SalesInvoiceItem, quantity: Decimal, restock: bool) -> Decimal:
    """Take returned quantity from the sale's allocations (latest allocation first); returns the actual purchase cost of the returned quantity."""
    allocations = list(
        db.scalars(
            select(InvoiceItemStockAllocation)
            .where(InvoiceItemStockAllocation.invoice_item_id == item.id)
            .order_by(InvoiceItemStockAllocation.id.desc())
            .with_for_update()
            .execution_options(populate_existing=True)
        )
    )
    left, cost = quantity, Decimal("0")
    for allocation in allocations:
        if left <= 0:
            break
        take = min(allocation.quantity - allocation.returned_quantity, left)
        if take <= 0:
            continue
        allocation.returned_quantity += take
        cost += take * allocation.unit_cost
        left -= take
        if restock:
            stock_service.restore_to_layer(db, tenant_id, allocation.stock_layer_id, take)
    if left > 0:  # should never happen if data is correct
        raise AppError(409, "allocation_mismatch", "Stock records for this line don't match the sale.")
    return cost


def create_return(db: Session, user_id: int, tenant_id: int, data: Any) -> SalesReturn:
    try:
        invoice = _lock_invoice(db, tenant_id, data.invoice_id)
        items = {item.id: item for item in _items(db, invoice.id, lock=True)}

        _check_lines(items, data.items)

        refund_method = None
        if data.refund_method_id is not None:
            refund_method = db.get(PaymentMethod, data.refund_method_id)
            if refund_method is None or refund_method.tenant_id != tenant_id:
                raise AppError(422, "invalid_reference", "Refund method not found.", {"field": "refund_method_id"})
            if refund_method.status != "active":
                raise AppError(422, "method_inactive", f'"{refund_method.name}" is inactive.', {"field": "refund_method_id"})

        sales_return = SalesReturn(
            tenant_id=tenant_id,
            return_no=next_code(db, tenant_id, SalesReturn.return_no, RETURN_PREFIX),
            invoice_id=invoice.id,
            customer_id=invoice.customer_id,
            return_date=data.return_date or today(),
            refund_method_id=refund_method.id if refund_method else None,
            note=data.note,
            created_by=user_id,
        )
        db.add(sales_return)
        db.flush()

        split = _split(invoice, items, data.items)
        for line, value in zip(data.items, split.values, strict=True):
            item = items[line.invoice_item_id]
            restock = line.return_type == "restock"
            cost = _take_allocations(db, tenant_id, item, line.quantity, restock)
            item.returned_quantity += line.quantity
            sales_return.items.append(
                SalesReturnItem(
                    tenant_id=tenant_id,
                    invoice_item_id=item.id,
                    product_id=item.product_id,
                    quantity=line.quantity,
                    return_type=line.return_type,
                    return_value=value,
                    loss_amount=ZERO if restock else money(cost),
                )
            )

        refund = split.refund
        if refund > 0 and refund_method is None:
            raise AppError(422, "refund_method_required", f"Refund of {refund} is due. Choose how the money is returned.",
                           {"field": "refund_method_id", "refund": str(refund)})

        sales_return.return_value = split.total
        sales_return.due_adjusted_amount = split.due_adjusted
        sales_return.refund_amount = refund
        invoice.return_amount += split.total
        invoice.refund_amount += refund
        if split.fully_returned:
            invoice.status = "returned"
        refresh_amounts(invoice)
        db.flush()
        customer_service.recalculate_totals(db, invoice.customer_id)
        db.commit()
    except Exception:
        db.rollback()
        raise
    return sales_return


# ---------- Reads ----------


@dataclass(frozen=True)
class ReturnView:
    sales_return: SalesReturn
    invoice: SalesInvoice
    customer: Customer
    refund_method: PaymentMethod | None
    items: list[tuple[SalesReturnItem, Product]]


def _view(db: Session, sales_return: SalesReturn, with_items: bool) -> ReturnView:
    items = []
    if with_items:
        items = [(i, db.get(Product, i.product_id)) for i in db.scalars(select(SalesReturnItem).where(SalesReturnItem.return_id == sales_return.id).order_by(SalesReturnItem.id))]
    method = db.get(PaymentMethod, sales_return.refund_method_id) if sales_return.refund_method_id else None
    return ReturnView(sales_return, db.get(SalesInvoice, sales_return.invoice_id), db.get(Customer, sales_return.customer_id), method, items)


def get_return(db: Session, tenant_id: int, return_id: int) -> ReturnView:
    sales_return = get_or_404(db, SalesReturn, return_id, tenant_id, "Return")
    db.refresh(sales_return)
    return _view(db, sales_return, with_items=True)


def list_returns(
    db: Session, tenant_id: int, *, page: int, per_page: int, customer_id: int | None, invoice_id: int | None,
    date_from: date | None, date_to: date | None,
) -> tuple[list[ReturnView], dict[str, int]]:
    stmt = select(SalesReturn).where(SalesReturn.tenant_id == tenant_id)
    if customer_id is not None:
        stmt = stmt.where(SalesReturn.customer_id == customer_id)
    if invoice_id is not None:
        stmt = stmt.where(SalesReturn.invoice_id == invoice_id)
    if date_from is not None:
        stmt = stmt.where(SalesReturn.return_date >= date_from)
    if date_to is not None:
        stmt = stmt.where(SalesReturn.return_date <= date_to)
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = list(db.scalars(stmt.order_by(SalesReturn.return_date.desc(), SalesReturn.id.desc()).limit(per_page).offset((page - 1) * per_page)))
    return [_view(db, r, with_items=False) for r in rows], {"page": page, "per_page": per_page, "total": total, "last_page": max(1, -(-total // per_page))}


def list_wastage(
    db: Session, tenant_id: int, *, page: int, per_page: int, product_id: int | None, date_from: date | None, date_to: date | None,
) -> tuple[list[dict], Decimal, dict[str, int]]:
    stmt = (
        select(SalesReturnItem, SalesReturn, SalesInvoice.invoice_no, Product)
        .join(SalesReturn, SalesReturn.id == SalesReturnItem.return_id)
        .join(SalesInvoice, SalesInvoice.id == SalesReturn.invoice_id)
        .join(Product, Product.id == SalesReturnItem.product_id)
        .where(SalesReturnItem.tenant_id == tenant_id, SalesReturnItem.return_type == "wastage")
    )
    if product_id is not None:
        stmt = stmt.where(SalesReturnItem.product_id == product_id)
    if date_from is not None:
        stmt = stmt.where(SalesReturn.return_date >= date_from)
    if date_to is not None:
        stmt = stmt.where(SalesReturn.return_date <= date_to)
    sub = stmt.subquery()
    total = db.scalar(select(func.count()).select_from(sub)) or 0
    total_loss = db.scalar(select(func.coalesce(func.sum(sub.c.loss_amount), 0))) or ZERO
    rows = db.execute(stmt.order_by(SalesReturn.return_date.desc(), SalesReturnItem.id.desc()).limit(per_page).offset((page - 1) * per_page)).all()
    items = [
        {
            "id": i.id, "return_id": r.id, "return_no": r.return_no, "return_date": r.return_date, "invoice_no": invoice_no,
            "product_id": p.id, "product_code": p.code, "product_name": p.name, "quantity": i.quantity, "loss_amount": i.loss_amount,
        }
        for i, r, invoice_no, p in rows
    ]
    return items, money(total_loss), {"page": page, "per_page": per_page, "total": total, "last_page": max(1, -(-total // per_page))}
