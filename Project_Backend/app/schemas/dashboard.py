"""Dashboard (module 14)."""

from datetime import date
from decimal import Decimal

from pydantic import BaseModel, Field


class PeriodOut(BaseModel):
    from_: date = Field(alias="from")
    to: date
    label: str

    model_config = {"populate_by_name": True}


class DashboardSummary(BaseModel):
    period: PeriodOut
    sales: Decimal = Field(description="Total billed (incl. VAT)")
    vat_collected: Decimal
    revenue: Decimal = Field(description="Net revenue: VAT, discounts and returns excluded")
    cost_of_goods: Decimal = Field(description="FIFO cost of goods")
    gross_profit: Decimal = Field(description="revenue − cost_of_goods")
    net_profit: Decimal = Field(description="gross_profit − expenses − wastage_loss")
    returns: Decimal
    wastage_loss: Decimal
    expenses: Decimal
    completed_invoices: int
    customer_due: Decimal = Field(description="Total outstanding across all customers right now (not period-scoped)")
    draft_invoices: int = Field(description="Current Draft invoices (not period-scoped)")
    customers: int = Field(description="Total customers, excluding Walk-in (not period-scoped)")


class LowStockItem(BaseModel):
    product_id: int
    code: str
    name: str
    unit: str | None
    stock: Decimal
    lowest_quantity: Decimal


class RecentInvoice(BaseModel):
    id: int
    invoice_no: str
    invoice_date: date
    customer: str
    status: str
    payment_status: str
    grand_total: Decimal
    due_amount: Decimal


class DueCustomer(BaseModel):
    id: int
    name: str
    phone: str | None
    total_due: Decimal


class RecentExpense(BaseModel):
    id: int
    title: str
    category: str
    amount: Decimal
    expense_date: date
