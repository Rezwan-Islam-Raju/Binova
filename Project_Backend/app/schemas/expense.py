"""Expense categories and expenses (module 13)."""

from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

CategoryStatus = Literal["active", "inactive"]
Amount = Annotated[Decimal, Field(gt=0, max_digits=14, decimal_places=2)]
Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=150)]
Note = Annotated[str | None, StringConstraints(strip_whitespace=True, max_length=2000)]


# ---------- Categories ----------


class ExpenseCategoryCreate(BaseModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]


class ExpenseCategoryUpdate(BaseModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)] | None = None
    status: CategoryStatus | None = None


class ExpenseCategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    status: CategoryStatus
    position: int
    created_at: datetime


class ExpenseCategoryReorder(BaseModel):
    ids: Annotated[list[int], Field(min_length=1, max_length=1000)]


# ---------- Expenses ----------


class ExpenseCreate(BaseModel):
    expense_category_id: int
    title: Title
    amount: Amount
    expense_date: date | None = Field(default=None, description="Defaults to today")
    note: Note = None


class ExpenseUpdate(BaseModel):
    expense_category_id: int | None = None
    title: Title | None = None
    amount: Amount | None = None
    expense_date: date | None = None
    note: Note = None


class Ref(BaseModel):
    id: int
    name: str


class ExpenseResponse(BaseModel):
    id: int
    category: Ref
    title: str
    amount: Decimal
    expense_date: date
    note: str | None
    created_by: int | None
    created_at: datetime


class ExpensePage(BaseModel):
    items: list[ExpenseResponse]
    total_amount: Decimal = Field(description="Sum of all filtered expenses (not just this page)")
    meta: dict[str, int]
