"""Module 14: dashboard. Logic lives in services/dashboard_service.py and services/analytics.py."""

from typing import Annotated, Literal, TypeAlias

from fastapi import APIRouter, Depends, Query

from app.api.async_session import AsyncSessionRoute
from app.api.deps import DbSession, require_menu
from app.models import User
from app.schemas.common import ErrorResponse
from app.schemas.dashboard import DashboardSummary, DueCustomer, LowStockItem, PeriodOut, RecentExpense, RecentInvoice
from app.services import dashboard_service as service
from app.utils.dates import resolve_period

router = APIRouter(route_class=AsyncSessionRoute)

MenuUser: TypeAlias = Annotated[User, Depends(require_menu("Dashboard"))]
_errors = {code: {"model": ErrorResponse} for code in (401, 403, 422)}


@router.get("/summary", response_model=DashboardSummary, responses=_errors)
def summary(
    user: MenuUser, db: DbSession, period: Annotated[Literal["today", "week", "month"], Query()] = "today"
) -> DashboardSummary:
    """Sales, Profit, VAT, Return, Wastage, Expense — by period (week = Monday to today).
    customer_due, draft_invoices, customers are the current state."""
    data = service.summary(db, user.tenant_id, resolve_period(period))
    data["period"] = PeriodOut(**{"from": data["period"]["from"], "to": data["period"]["to"], "label": data["period"]["label"]})
    return DashboardSummary(**data)


@router.get("/low-stock", response_model=list[LowStockItem], responses=_errors)
def low_stock(user: MenuUser, db: DbSession) -> list[LowStockItem]:
    """Lowest stock first, max 10 (Active products)."""
    items, lowest = service.low_stock(db, user.tenant_id)
    return [
        LowStockItem(product_id=v.product.id, code=v.product.code, name=v.product.name, unit=v.product.unit.name if v.product.unit else None,
                     stock=v.stock, lowest_quantity=lowest)
        for v in items
    ]


@router.get("/recent-invoices", response_model=list[RecentInvoice], responses=_errors)
def recent_invoices(user: MenuUser, db: DbSession) -> list[RecentInvoice]:
    """The latest 10 invoices (including Drafts)."""
    return [
        RecentInvoice(id=i.id, invoice_no=i.invoice_no, invoice_date=i.invoice_date, customer=c.name, status=i.status,
                      payment_status=i.payment_status, grand_total=i.grand_total, due_amount=i.due_amount)
        for i, c in service.recent_invoices(db, user.tenant_id)
    ]


@router.get("/due-customers", response_model=list[DueCustomer], responses=_errors)
def due_customers(user: MenuUser, db: DbSession) -> list[DueCustomer]:
    """Highest due first, max 10 customers."""
    return [DueCustomer(id=c.id, name=c.name, phone=c.phone, total_due=c.total_due) for c in service.due_customers(db, user.tenant_id)]


@router.get("/recent-expenses", response_model=list[RecentExpense], responses=_errors)
def recent_expenses(user: MenuUser, db: DbSession) -> list[RecentExpense]:
    """The latest 10 expenses."""
    return [
        RecentExpense(id=e.id, title=e.title, category=c.name, amount=e.amount, expense_date=e.expense_date)
        for e, c in service.recent_expenses(db, user.tenant_id)
    ]
