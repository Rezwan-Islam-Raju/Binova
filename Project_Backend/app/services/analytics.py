"""Shared calculations for the dashboard and reports (single place).

Definitions (keyed by invoice date; only Completed / Returned invoices):
    sales         = Σ grand_total                  total billed to customers (incl. VAT)
    vat_collected = Σ vat_amount
    revenue       = Σ net line revenue: line_total × (sold − returned) ÷ sold × taxable ÷ sub_total
                    (excl. VAT, discounts and returns)
    cogs          = Σ allocation × (quantity − returned_quantity) × unit_cost   FIFO purchase cost of what actually sold
    gross_profit  = revenue − cogs
Keyed by return date:
    returns       = Σ return_value
    wastage_loss  = Σ wastage loss_amount          purchase cost of wasted goods
Keyed by expense date:
    expenses      = Σ amount
    net_profit    = gross_profit − expenses − wastage_loss
"""

from dataclasses import dataclass
from decimal import Decimal
from typing import Any

from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from app.models import (
    Expense,
    InvoiceItemStockAllocation,
    SalesInvoice,
    SalesInvoiceItem,
    SalesReturn,
    SalesReturnItem,
)
from app.utils.dates import Period
from app.utils.money import money

COUNTED = ("completed", "returned")
ZERO = Decimal("0")


def _in_period(column: Any, period: Period) -> Any:
    return column.between(period.start, period.end)


def counted_invoices(tenant_id: int, period: Period) -> Any:
    return (SalesInvoice.tenant_id == tenant_id, SalesInvoice.status.in_(COUNTED), _in_period(SalesInvoice.invoice_date, period))


def net_line_revenue() -> Any:
    """Net revenue of one line (excluding VAT, discounts and returns)."""
    net_share = (SalesInvoiceItem.quantity - SalesInvoiceItem.returned_quantity) / SalesInvoiceItem.quantity
    vat_free_share = case((SalesInvoice.sub_total > 0, SalesInvoice.taxable_amount / SalesInvoice.sub_total), else_=0)
    return SalesInvoiceItem.line_total * net_share * vat_free_share


def net_allocation_cost() -> Any:
    return (InvoiceItemStockAllocation.quantity - InvoiceItemStockAllocation.returned_quantity) * InvoiceItemStockAllocation.unit_cost


@dataclass(frozen=True)
class Figures:
    sales: Decimal
    vat_collected: Decimal
    revenue: Decimal
    cogs: Decimal
    gross_profit: Decimal
    returns: Decimal
    wastage_loss: Decimal
    expenses: Decimal
    net_profit: Decimal
    invoice_count: int


def figures(db: Session, tenant_id: int, period: Period) -> Figures:
    where = counted_invoices(tenant_id, period)
    sales, vat, count = db.execute(
        select(func.coalesce(func.sum(SalesInvoice.grand_total), 0), func.coalesce(func.sum(SalesInvoice.vat_amount), 0), func.count())
        .where(*where)
    ).one()
    revenue = db.scalar(
        select(func.coalesce(func.sum(net_line_revenue()), 0)).select_from(SalesInvoiceItem).join(SalesInvoice).where(*where)
    )
    cogs = db.scalar(
        select(func.coalesce(func.sum(net_allocation_cost()), 0))
        .select_from(InvoiceItemStockAllocation)
        .join(SalesInvoiceItem, SalesInvoiceItem.id == InvoiceItemStockAllocation.invoice_item_id)
        .join(SalesInvoice, SalesInvoice.id == SalesInvoiceItem.invoice_id)
        .where(*where)
    )
    returns = db.scalar(
        select(func.coalesce(func.sum(SalesReturn.return_value), 0)).where(SalesReturn.tenant_id == tenant_id, _in_period(SalesReturn.return_date, period))
    )
    wastage = db.scalar(
        select(func.coalesce(func.sum(SalesReturnItem.loss_amount), 0))
        .join(SalesReturn, SalesReturn.id == SalesReturnItem.return_id)
        .where(SalesReturnItem.tenant_id == tenant_id, SalesReturnItem.return_type == "wastage", _in_period(SalesReturn.return_date, period))
    )
    expenses = db.scalar(
        select(func.coalesce(func.sum(Expense.amount), 0)).where(Expense.tenant_id == tenant_id, _in_period(Expense.expense_date, period))
    )
    revenue, cogs = money(revenue), money(cogs)
    gross = revenue - cogs
    wastage, expenses = money(wastage), money(expenses)
    return Figures(
        sales=money(sales), vat_collected=money(vat), revenue=revenue, cogs=cogs, gross_profit=gross, returns=money(returns),
        wastage_loss=wastage, expenses=expenses, net_profit=gross - expenses - wastage, invoice_count=count,
    )
