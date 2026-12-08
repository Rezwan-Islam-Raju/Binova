from datetime import date
from decimal import Decimal

from sqlalchemy import CheckConstraint, Date, Index, Integer, String, Text, func, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, IdMixin, TimestampMixin, fk, money, status_column, tenant_fk


class ExpenseCategory(IdMixin, TimestampMixin, Base):
    __tablename__ = "expense_categories"
    __table_args__ = (CheckConstraint("status IN ('active', 'inactive')", name="ck_expense_categories_status"),)

    tenant_id: Mapped[int] = tenant_fk("expense_categories")
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    status: Mapped[str] = status_column()
    position: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))


Index("uq_expense_categories_tenant_name", ExpenseCategory.tenant_id, func.lower(ExpenseCategory.name), unique=True)
Index("ix_expense_categories_tenant_position", ExpenseCategory.tenant_id, ExpenseCategory.position)


class Expense(IdMixin, TimestampMixin, Base):
    __tablename__ = "expenses"
    __table_args__ = (CheckConstraint("amount > 0", name="ck_expenses_amount"),)

    tenant_id: Mapped[int] = tenant_fk("expenses")
    expense_category_id: Mapped[int] = fk("expense_categories.id", "fk_expenses_category", ondelete="RESTRICT")
    title: Mapped[str] = mapped_column(String(150), nullable=False)
    amount: Mapped[Decimal] = money(default=False)
    expense_date: Mapped[date] = mapped_column(Date, nullable=False)
    note: Mapped[str | None] = mapped_column(Text)
    created_by: Mapped[int | None] = fk("users.id", "fk_expenses_created_by", nullable=True)

    category = relationship("ExpenseCategory")


Index("ix_expenses_tenant_date", Expense.tenant_id, Expense.expense_date.desc())
