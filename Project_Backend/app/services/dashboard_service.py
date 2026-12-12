"""Dashboard (Module 14). Calculations in services/analytics.py, this just wires them up."""

from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Customer, Expense, ExpenseCategory, SalesInvoice
from app.services import analytics, product_service
from app.utils.dates import Period
from app.utils.money import money

LIMIT = 10


def summary(db: Session, tenant_id: int, period: Period) -> dict:
    f = analytics.figures(db, tenant_id, period)
    due = db.scalar(select(func.coalesce(func.sum(Customer.total_due), 0)).where(Customer.tenant_id == tenant_id))
    drafts = db.scalar(select(func.count()).where(SalesInvoice.tenant_id == tenant_id, SalesInvoice.status == "draft"))
    customers = db.scalar(select(func.count()).where(Customer.tenant_id == tenant_id, Customer.is_walk_in.is_(False)))
    return {
        "period": {"from": period.start, "to": period.end, "label": period.label},
        "sales": f.sales,
        "vat_collected": f.vat_collected,
        "revenue": f.revenue,
        "cost_of_goods": f.cogs,
        "gross_profit": f.gross_profit,
        "net_profit": f.net_profit,
        "returns": f.returns,
        "wastage_loss": f.wastage_loss,
        "expenses": f.expenses,
        "completed_invoices": f.invoice_count,
        # These are current state, not period figures
        "customer_due": money(due),
        "draft_invoices": drafts,
        "customers": customers,
    }


def low_stock(db: Session, tenant_id: int) -> tuple[list[product_service.ProductView], Decimal]:
    items, _ = product_service.list_products(
        db, tenant_id, page=1, per_page=LIMIT, search=None, category_id=None, status="active", low_stock=True
    )
    items.sort(key=lambda v: v.stock)  # lowest stock first
    return items, product_service.lowest_quantity(db, tenant_id)


def recent_invoices(db: Session, tenant_id: int) -> list[tuple[SalesInvoice, Customer]]:
    rows = db.execute(
        select(SalesInvoice, Customer)
        .join(Customer, Customer.id == SalesInvoice.customer_id)
        .where(SalesInvoice.tenant_id == tenant_id)
        .order_by(SalesInvoice.invoice_date.desc(), SalesInvoice.id.desc())
        .limit(LIMIT)
    ).all()
    return [(i, c) for i, c in rows]


def due_customers(db: Session, tenant_id: int) -> list[Customer]:
    return list(
        db.scalars(
            select(Customer).where(Customer.tenant_id == tenant_id, Customer.total_due > 0).order_by(Customer.total_due.desc(), Customer.id).limit(LIMIT)
        )
    )


def recent_expenses(db: Session, tenant_id: int) -> list[tuple[Expense, ExpenseCategory]]:
    rows = db.execute(
        select(Expense, ExpenseCategory)
        .join(ExpenseCategory, ExpenseCategory.id == Expense.expense_category_id)
        .where(Expense.tenant_id == tenant_id)
        .order_by(Expense.expense_date.desc(), Expense.id.desc())
        .limit(LIMIT)
    ).all()
    return [(e, c) for e, c in rows]
