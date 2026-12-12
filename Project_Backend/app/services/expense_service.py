"""Business logic for expenses (Module 13).

Rules:
- Category names are case-insensitive unique per tenant; Active / Inactive; Drag & Drop order
- Can't delete a category that has expenses
- No new expenses in an Inactive category (existing expenses stay fine)
"""

from datetime import date
from decimal import Decimal
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.models import Expense, ExpenseCategory
from app.services.common import get_or_404
from app.utils.dates import today
from app.utils.money import ZERO, money

# ---------- Categories ----------


def _category(db: Session, tenant_id: int, category_id: int) -> ExpenseCategory:
    return get_or_404(db, ExpenseCategory, category_id, tenant_id, "Expense category")


def _ensure_name_free(db: Session, tenant_id: int, name: str, exclude_id: int | None = None) -> None:
    stmt = select(ExpenseCategory.id).where(ExpenseCategory.tenant_id == tenant_id, func.lower(ExpenseCategory.name) == name.lower())
    if exclude_id is not None:
        stmt = stmt.where(ExpenseCategory.id != exclude_id)
    if db.scalar(stmt) is not None:
        raise AppError(409, "name_taken", f'Expense category "{name}" already exists.')


def _commit(db: Session, name: str | None) -> None:
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise AppError(409, "name_taken", f'Expense category "{name}" already exists.') from exc


def list_categories(db: Session, tenant_id: int, status: str | None) -> list[ExpenseCategory]:
    stmt = select(ExpenseCategory).where(ExpenseCategory.tenant_id == tenant_id)
    if status:
        stmt = stmt.where(ExpenseCategory.status == status)
    return list(db.scalars(stmt.order_by(ExpenseCategory.position, ExpenseCategory.id)))


def create_category(db: Session, tenant_id: int, name: str) -> ExpenseCategory:
    _ensure_name_free(db, tenant_id, name)
    last = db.scalar(select(func.max(ExpenseCategory.position)).where(ExpenseCategory.tenant_id == tenant_id)) or 0
    category = ExpenseCategory(tenant_id=tenant_id, name=name, position=last + 1)
    db.add(category)
    _commit(db, name)
    db.refresh(category)
    return category


def update_category(db: Session, tenant_id: int, category_id: int, *, name: str | None, status: str | None) -> ExpenseCategory:
    category = _category(db, tenant_id, category_id)
    if name is not None:
        _ensure_name_free(db, tenant_id, name, exclude_id=category.id)
        category.name = name
    if status is not None:
        category.status = status
    _commit(db, name)
    db.refresh(category)
    return category


def delete_category(db: Session, tenant_id: int, category_id: int) -> None:
    category = _category(db, tenant_id, category_id)
    if db.scalar(select(Expense.id).where(Expense.expense_category_id == category.id).limit(1)) is not None:
        raise AppError(409, "category_has_expenses", f'"{category.name}" has expenses. Mark it inactive instead.')
    db.delete(category)
    db.commit()


def reorder_categories(db: Session, tenant_id: int, ids: list[int]) -> list[ExpenseCategory]:
    """All of the tenant's category ids, each exactly once, in the new order."""
    categories = {c.id: c for c in db.scalars(select(ExpenseCategory).where(ExpenseCategory.tenant_id == tenant_id))}
    if len(ids) != len(set(ids)) or set(ids) != set(categories):
        raise AppError(422, "invalid_order", "Send every expense category id exactly once.")
    for position, category_id in enumerate(ids, start=1):
        categories[category_id].position = position
    db.commit()
    return list_categories(db, tenant_id, None)


# ---------- Expenses ----------


def _active_category(db: Session, tenant_id: int, category_id: int) -> ExpenseCategory:
    category = db.get(ExpenseCategory, category_id)
    if category is None or category.tenant_id != tenant_id:
        raise AppError(422, "invalid_reference", "Expense category not found.", {"field": "expense_category_id"})
    if category.status != "active":
        raise AppError(422, "category_inactive", f'"{category.name}" is inactive.', {"field": "expense_category_id"})
    return category


def _get(db: Session, tenant_id: int, expense_id: int) -> Expense:
    expense = get_or_404(db, Expense, expense_id, tenant_id, "Expense")
    db.refresh(expense)
    return expense


def get_expense(db: Session, tenant_id: int, expense_id: int) -> Expense:
    return _get(db, tenant_id, expense_id)


def create_expense(db: Session, user_id: int, tenant_id: int, data: Any) -> Expense:
    category = _active_category(db, tenant_id, data.expense_category_id)
    expense = Expense(
        tenant_id=tenant_id,
        expense_category_id=category.id,
        title=data.title,
        amount=money(data.amount),
        expense_date=data.expense_date or today(),
        note=data.note,
        created_by=user_id,
    )
    db.add(expense)
    db.commit()
    return _get(db, tenant_id, expense.id)


def update_expense(db: Session, tenant_id: int, expense_id: int, changes: dict[str, Any]) -> Expense:
    expense = _get(db, tenant_id, expense_id)
    new_category = changes.get("expense_category_id")
    if new_category is not None and new_category != expense.expense_category_id:
        expense.expense_category_id = _active_category(db, tenant_id, new_category).id
    if changes.get("title") is not None:
        expense.title = changes["title"]
    if changes.get("amount") is not None:
        expense.amount = money(changes["amount"])
    if changes.get("expense_date") is not None:
        expense.expense_date = changes["expense_date"]
    if "note" in changes:
        expense.note = changes["note"]
    db.commit()
    return _get(db, tenant_id, expense.id)


def delete_expense(db: Session, tenant_id: int, expense_id: int) -> None:
    db.delete(_get(db, tenant_id, expense_id))
    db.commit()


def list_expenses(
    db: Session, tenant_id: int, *, page: int, per_page: int, search: str | None, category_id: int | None,
    date_from: date | None, date_to: date | None,
) -> tuple[list[tuple[Expense, ExpenseCategory]], Decimal, dict[str, int]]:
    stmt = (
        select(Expense, ExpenseCategory)
        .join(ExpenseCategory, ExpenseCategory.id == Expense.expense_category_id)
        .where(Expense.tenant_id == tenant_id)
    )
    if search:
        stmt = stmt.where(func.lower(Expense.title).like(f"%{search.lower()}%"))
    if category_id is not None:
        stmt = stmt.where(Expense.expense_category_id == category_id)
    if date_from is not None:
        stmt = stmt.where(Expense.expense_date >= date_from)
    if date_to is not None:
        stmt = stmt.where(Expense.expense_date <= date_to)
    sub = stmt.subquery()
    total = db.scalar(select(func.count()).select_from(sub)) or 0
    total_amount = db.scalar(select(func.coalesce(func.sum(sub.c.amount), 0))) or ZERO
    rows = db.execute(stmt.order_by(Expense.expense_date.desc(), Expense.id.desc()).limit(per_page).offset((page - 1) * per_page)).all()
    meta = {"page": page, "per_page": per_page, "total": total, "last_page": max(1, -(-total // per_page))}
    return [(e, c) for e, c in rows], money(total_amount), meta
