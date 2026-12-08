"""মডিউল ১৩: এক্সপেন্স ক্যাটাগরি ও খরচ। লজিক services/expense_service.py-তে।"""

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


# ---------- এক্সপেন্স ক্যাটাগরি ----------


@categories_router.get("", response_model=list[ExpenseCategoryResponse], responses=_errors)
def list_categories(
    user: MenuUser, db: DbSession, category_status: Annotated[CategoryStatus | None, Query(alias="status")] = None
) -> list[ExpenseCategoryResponse]:
    """`position` অনুযায়ী পুরো তালিকা; `?status=active` দিলে শুধু চালু ক্যাটাগরি (খরচ যোগের ড্রপডাউন)।"""
    return [ExpenseCategoryResponse.model_validate(c) for c in service.list_categories(db, user.tenant_id, category_status)]


@categories_router.post("", response_model=ExpenseCategoryResponse, status_code=status.HTTP_201_CREATED, responses=_errors)
def create_category(body: ExpenseCategoryCreate, user: MenuUser, db: DbSession) -> ExpenseCategoryResponse:
    """নতুন এক্সপেন্স ক্যাটাগরি (তালিকার শেষে); নাম কেস-ইনসেনসিটিভ ইউনিক।"""
    return ExpenseCategoryResponse.model_validate(service.create_category(db, user.tenant_id, body.name))


@categories_router.put("/reorder", response_model=list[ExpenseCategoryResponse], responses=_errors)
def reorder_categories(body: ExpenseCategoryReorder, user: MenuUser, db: DbSession) -> list[ExpenseCategoryResponse]:
    """সব ক্যাটাগরির id নতুন ক্রমে।"""
    return [ExpenseCategoryResponse.model_validate(c) for c in service.reorder_categories(db, user.tenant_id, body.ids)]


@categories_router.patch("/{category_id}", response_model=ExpenseCategoryResponse, responses=_errors)
def update_category(category_id: int, body: ExpenseCategoryUpdate, user: MenuUser, db: DbSession) -> ExpenseCategoryResponse:
    """নাম বা Active / Inactive।"""
    category = service.update_category(db, user.tenant_id, category_id, name=body.name, status=body.status)
    return ExpenseCategoryResponse.model_validate(category)


@categories_router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT, responses=_errors)
def delete_category(category_id: int, user: MenuUser, db: DbSession) -> None:
    """খরচ থাকলে ডিলিট নয় (409); তখন Inactive করুন।"""
    service.delete_category(db, user.tenant_id, category_id)


# ---------- খরচ ----------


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
    """নতুন তারিখ আগে; search = শিরোনাম। সাথে ফিল্টারের মোট খরচ।"""
    rows, total_amount, meta = service.list_expenses(
        db, user.tenant_id, page=paging.page, per_page=paging.per_page, search=paging.search, category_id=category_id,
        date_from=date_from, date_to=date_to,
    )
    return ExpensePage(items=[_out(e, c) for e, c in rows], total_amount=total_amount, meta=meta)


@router.post("", response_model=ExpenseResponse, status_code=status.HTTP_201_CREATED, responses=_errors)
def create_expense(body: ExpenseCreate, user: MenuUser, db: DbSession) -> ExpenseResponse:
    """Inactive ক্যাটাগরিতে নয় (422)। তারিখ না দিলে আজ।"""
    expense = service.create_expense(db, user.id, user.tenant_id, body)
    return _out(expense, expense.category)


@router.get("/{expense_id}", response_model=ExpenseResponse, responses=_errors)
def get_expense(expense_id: int, user: MenuUser, db: DbSession) -> ExpenseResponse:
    """একটা খরচ।"""
    expense = service.get_expense(db, user.tenant_id, expense_id)
    return _out(expense, expense.category)


@router.patch("/{expense_id}", response_model=ExpenseResponse, responses=_errors)
def update_expense(expense_id: int, body: ExpenseUpdate, user: MenuUser, db: DbSession) -> ExpenseResponse:
    """শুধু পাঠানো ফিল্ড বদলায়; Inactive ক্যাটাগরিতে সরানো যায় না (422)।"""
    expense = service.update_expense(db, user.tenant_id, expense_id, body.model_dump(exclude_unset=True))
    return _out(expense, expense.category)


@router.delete("/{expense_id}", status_code=status.HTTP_204_NO_CONTENT, responses=_errors)
def delete_expense(expense_id: int, user: MenuUser, db: DbSession) -> None:
    """খরচ মুছে ফেলা।"""
    service.delete_expense(db, user.tenant_id, expense_id)
