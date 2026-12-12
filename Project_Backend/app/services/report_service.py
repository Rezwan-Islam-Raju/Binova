"""Reports (Module 15).

All reports share the same shape: title, period, columns, rows, totals — so one Excel export works for all.
Calculation definitions are in services/analytics.py.
"""

from dataclasses import dataclass, field
from datetime import date, timedelta
from decimal import Decimal
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import (
    Category,
    Customer,
    Expense,
    ExpenseCategory,
    InvoiceItemStockAllocation,
    Product,
    SalesInvoice,
    SalesInvoiceItem,
    SalesReturn,
    StockLayer,
    Unit,
)
from app.services import analytics
from app.utils.dates import Period
from app.utils.money import money


@dataclass
class Report:
    title: str
    period: Period
    columns: list[tuple[str, str]]  # (key, label)
    rows: list[dict[str, Any]]
    totals: dict[str, Any] = field(default_factory=dict)


def _days(period: Period) -> list[date]:
    return [period.start + timedelta(days=i) for i in range((period.end - period.start).days + 1)]


# ---------- Sales ----------


def sales(db: Session, tenant_id: int, period: Period) -> Report:
    where = analytics.counted_invoices(tenant_id, period)
    by_day = {
        d: (n, s, v)
        for d, n, s, v in db.execute(
            select(SalesInvoice.invoice_date, func.count(), func.sum(SalesInvoice.grand_total), func.sum(SalesInvoice.vat_amount))
            .where(*where)
            .group_by(SalesInvoice.invoice_date)
        ).all()
    }
    returns = dict(
        db.execute(
            select(SalesReturn.return_date, func.sum(SalesReturn.return_value))
            .where(SalesReturn.tenant_id == tenant_id, SalesReturn.return_date.between(period.start, period.end))
            .group_by(SalesReturn.return_date)
        ).all()
    )
    rows = []
    for day in _days(period):
        n, s, v = by_day.get(day, (0, 0, 0))
        r = returns.get(day, 0)
        rows.append({"date": day, "invoices": n, "sales": money(s), "vat": money(v), "returns": money(r), "net_sales": money(s) - money(r)})
    totals = {k: sum((row[k] for row in rows), Decimal("0")) for k in ("sales", "vat", "returns", "net_sales")}
    totals["invoices"] = sum(row["invoices"] for row in rows)
    columns = [("date", "Date"), ("invoices", "Invoices"), ("sales", "Sales"), ("vat", "VAT"), ("returns", "Returns"), ("net_sales", "Net sales")]
    return Report("Sales report", period, columns, rows, totals)


# ---------- Profit / loss ----------


def profit_loss(db: Session, tenant_id: int, period: Period) -> Report:
    f = analytics.figures(db, tenant_id, period)
    lines = [
        ("Sales (billed, incl. VAT)", f.sales),
        ("Less: VAT collected", f.vat_collected),
        ("Revenue (net of VAT, discounts and returns)", f.revenue),
        ("Less: Cost of goods sold (FIFO)", f.cogs),
        ("Gross profit", f.gross_profit),
        ("Less: Expenses", f.expenses),
        ("Less: Wastage loss", f.wastage_loss),
        ("Net profit", f.net_profit),
    ]
    rows = [{"line": label, "amount": amount} for label, amount in lines]
    totals = {"gross_profit": f.gross_profit, "net_profit": f.net_profit, "returns": f.returns}
    return Report("Profit & loss", period, [("line", "Item"), ("amount", "Amount")], rows, totals)


# ---------- Due ----------


def due(db: Session, tenant_id: int, period: Period) -> Report:
    """Invoices in the period that still have money outstanding."""
    rows_db = db.execute(
        select(SalesInvoice, Customer)
        .join(Customer, Customer.id == SalesInvoice.customer_id)
        .where(*analytics.counted_invoices(tenant_id, period), SalesInvoice.due_amount > 0)
        .order_by(SalesInvoice.due_amount.desc(), SalesInvoice.id)
    ).all()
    rows = [
        {
            "invoice_no": inv.invoice_no, "date": inv.invoice_date, "customer": cust.name, "phone": cust.phone or "",
            "grand_total": inv.grand_total, "paid": inv.paid_amount - inv.refund_amount, "due": inv.due_amount,
        }
        for inv, cust in rows_db
    ]
    totals = {k: sum((r[k] for r in rows), Decimal("0")) for k in ("grand_total", "paid", "due")}
    columns = [("invoice_no", "Invoice"), ("date", "Date"), ("customer", "Customer"), ("phone", "Phone"), ("grand_total", "Grand total"), ("paid", "Paid"), ("due", "Due")]
    return Report("Due report", period, columns, rows, totals)


# ---------- Stock ----------


def stock(db: Session, tenant_id: int, period: Period) -> Report:
    """Per product: stock in during the period, sold during the period (net of returns), current stock and its FIFO value."""
    stock_in = dict(
        db.execute(
            select(StockLayer.product_id, func.sum(StockLayer.quantity))
            .where(StockLayer.tenant_id == tenant_id, StockLayer.stock_date.between(period.start, period.end))
            .group_by(StockLayer.product_id)
        ).all()
    )
    sold = dict(
        db.execute(
            select(SalesInvoiceItem.product_id, func.sum(SalesInvoiceItem.quantity - SalesInvoiceItem.returned_quantity))
            .join(SalesInvoice, SalesInvoice.id == SalesInvoiceItem.invoice_id)
            .where(*analytics.counted_invoices(tenant_id, period))
            .group_by(SalesInvoiceItem.product_id)
        ).all()
    )
    current = {
        pid: (qty, value)
        for pid, qty, value in db.execute(
            select(StockLayer.product_id, func.sum(StockLayer.remaining_quantity), func.sum(StockLayer.remaining_quantity * StockLayer.purchase_unit_cost))
            .where(StockLayer.tenant_id == tenant_id)
            .group_by(StockLayer.product_id)
        ).all()
    }
    products = db.execute(
        select(Product, Category.name, Unit.name)
        .join(Category, Category.id == Product.category_id)
        .outerjoin(Unit, Unit.id == Product.unit_id)
        .where(Product.tenant_id == tenant_id)
        .order_by(Product.position, Product.id)
    ).all()
    zero = Decimal("0")
    rows = []
    for product, category, unit in products:
        qty, value = current.get(product.id, (zero, zero))
        rows.append({
            "code": product.code, "product": product.name, "category": category, "unit": unit or "",
            "stock_in": stock_in.get(product.id, zero), "sold": sold.get(product.id, zero),
            "current_stock": qty, "stock_value": money(value),
        })
    totals = {"stock_value": sum((r["stock_value"] for r in rows), zero)}
    columns = [("code", "Code"), ("product", "Product"), ("category", "Category"), ("unit", "Unit"), ("stock_in", "Stock in"),
               ("sold", "Sold"), ("current_stock", "Current stock"), ("stock_value", "Stock value (FIFO)")]
    return Report("Stock report", period, columns, rows, totals)


# ---------- Expenses ----------


def expenses(db: Session, tenant_id: int, period: Period) -> Report:
    rows_db = db.execute(
        select(ExpenseCategory.name, func.count(Expense.id), func.sum(Expense.amount))
        .join(ExpenseCategory, ExpenseCategory.id == Expense.expense_category_id)
        .where(Expense.tenant_id == tenant_id, Expense.expense_date.between(period.start, period.end))
        .group_by(ExpenseCategory.id, ExpenseCategory.name, ExpenseCategory.position)
        .order_by(func.sum(Expense.amount).desc())
    ).all()
    rows = [{"category": name, "entries": n, "amount": money(total)} for name, n, total in rows_db]
    totals = {"entries": sum(r["entries"] for r in rows), "amount": sum((r["amount"] for r in rows), Decimal("0"))}
    return Report("Expense report", period, [("category", "Category"), ("entries", "Entries"), ("amount", "Amount")], rows, totals)


REPORTS = {"sales": sales, "profit-loss": profit_loss, "due": due, "stock": stock, "expenses": expenses}
