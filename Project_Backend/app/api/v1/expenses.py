"""Module 13: expense categories and expenses. Logic lives in services/expense_service.py."""

from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status

from app.api.async_session import AsyncSessionRoute
from app.api.deps import DbSession, Paging, require_menu
from app.models import Expense, ExpenseCategory, User
from app.schemas.common import ErrorResponse
from app.schemas.expense import (
    CategoryStatus,
    ExpenseCategoryCreate,
    ExpenseCategoryReorder,
    ExpenseCategoryResponse,
    ExpenseCategoryUpdate,
    ExpenseCreate,
    ExpensePage,
    ExpenseResponse,
    ExpenseUpdate,
    Ref,
)
from app.services import expense_service as service

categories_router = APIRouter(route_class=AsyncSessionRoute)
router = APIRouter(route_class=AsyncSessionRoute)

MenuUser = Annotated[User, Depends(require_menu("Expenses"))]
_errors = {code: {"model": ErrorResponse} for code in (401, 403, 404, 409, 422)}


# ---------- Expense categories ----------


@categories_router.get("", response_model=list[ExpenseCategoryResponse], responses=_errors)
def list_categories(
    user: MenuUser, db: DbSession, category_status: Annotated[CategoryStatus | None, Query(alias="status")] = None
) -> list[ExpenseCategoryResponse]:
    """Full list by `position`; `?status=active` returns only active categories (expense add dropdown)."""
    return [ExpenseCategoryResponse.model_validate(c) for c in service.list_categories(db, user.tenant_id, category_status)]


@categories_router.post("", response_model=ExpenseCategoryResponse, status_code=status.HTTP_201_CREATED, responses=_errors)
def create_category(body: ExpenseCategoryCreate, user: MenuUser, db: DbSession) -> ExpenseCategoryResponse:
    """New expense category (at end of list); name is case-insensitively unique."""
    return ExpenseCategoryResponse.model_validate(service.create_category(db, user.tenant_id, body.name))


@categories_router.put("/reorder", response_model=list[ExpenseCategoryResponse], responses=_errors)
def reorder_categories(body: ExpenseCategoryReorder, user: MenuUser, db: DbSession) -> list[ExpenseCategoryResponse]:
    """All category ids in their new order."""
    return [ExpenseCategoryResponse.model_validate(c) for c in service.reorder_categories(db, user.tenant_id, body.ids)]


@categories_router.patch("/{category_id}", response_model=ExpenseCategoryResponse, responses=_errors)
def update_category(category_id: int, body: ExpenseCategoryUpdate, user: MenuUser, db: DbSession) -> ExpenseCategoryResponse:
    """Name or Active / Inactive."""
    category = service.update_category(db, user.tenant_id, category_id, name=body.name, status=body.status)
    return ExpenseCategoryResponse.model_validate(category)


@categories_router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT, responses=_errors)
def delete_category(category_id: int, user: MenuUser, db: DbSession) -> None:
    """Cannot delete if expenses exist (409); set Inactive instead."""
    service.delete_category(db, user.tenant_id, category_id)


# ---------- Expenses ----------


def _out(expense: Expense, category: ExpenseCategory) -> ExpenseResponse:
    return ExpenseResponse(
        id=expense.id,
        category=Ref(id=category.id, name=category.name),
        title=expense.title,
        amount=expense.amount,
        expense_date=expense.expense_date,
        note=expense.note,
        created_by=expense.created_by,
        created_at=expense.created_at,
    )


@router.get("", response_model=ExpensePage, responses=_errors)
def list_expenses(
    user: MenuUser,
    db: DbSession,
    paging: Paging,
    category_id: Annotated[int | None, Query()] = None,
    date_from: Annotated[date | None, Query(alias="from")] = None,
    date_to: Annotated[date | None, Query(alias="to")] = None,
) -> ExpensePage:
    """Newest date first; search = title. Includes total expense for the filter."""
    rows, total_amount, meta = service.list_expenses(
        db, user.tenant_id, page=paging.page, per_page=paging.per_page, search=paging.search, category_id=category_id,
        date_from=date_from, date_to=date_to,
    )
    return ExpensePage(items=[_out(e, c) for e, c in rows], total_amount=total_amount, meta=meta)


@router.post("", response_model=ExpenseResponse, status_code=status.HTTP_201_CREATED, responses=_errors)
def create_expense(body: ExpenseCreate, user: MenuUser, db: DbSession) -> ExpenseResponse:
    """Not to an Inactive category (422). Date defaults to today."""
    expense = service.create_expense(db, user.id, user.tenant_id, body)
    return _out(expense, expense.category)


@router.get("/{expense_id}", response_model=ExpenseResponse, responses=_errors)
def get_expense(expense_id: int, user: MenuUser, db: DbSession) -> ExpenseResponse:
    """A single expense."""
    expense = service.get_expense(db, user.tenant_id, expense_id)
    return _out(expense, expense.category)


@router.patch("/{expense_id}", response_model=ExpenseResponse, responses=_errors)
def update_expense(expense_id: int, body: ExpenseUpdate, user: MenuUser, db: DbSession) -> ExpenseResponse:
    """Only sent fields are changed; cannot move to an Inactive category (422)."""
    expense = service.update_expense(db, user.tenant_id, expense_id, body.model_dump(exclude_unset=True))
    return _out(expense, expense.category)


@router.delete("/{expense_id}", status_code=status.HTTP_204_NO_CONTENT, responses=_errors)
def delete_expense(expense_id: int, user: MenuUser, db: DbSession) -> None:
    """Delete the expense."""
    service.delete_expense(db, user.tenant_id, expense_id)
