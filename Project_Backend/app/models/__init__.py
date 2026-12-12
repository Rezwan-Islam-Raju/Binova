"""All models must be imported here so that Alembic can find every table."""

from app.models.attribute import ATTRIBUTE_MODELS, Color, Size, Unit, Weight
from app.models.base import Base
from app.models.business_settings import BusinessSettings
from app.models.category import Category
from app.models.customer import Customer
from app.models.expense import Expense, ExpenseCategory
from app.models.invoice import InvoiceItemStockAllocation, SalesInvoice, SalesInvoiceItem
from app.models.menu import Menu, RoleDefaultMenu, UserMenu
from app.models.payment import CustomerPayment, PaymentMethod
from app.models.product import Product
from app.models.sales_return import SalesReturn, SalesReturnItem
from app.models.stock import StockLayer
from app.models.tenant import Tenant
from app.models.user import PasswordResetOtp, TokenBlacklist, User

__all__ = [
    "ATTRIBUTE_MODELS",
    "Base",
    "BusinessSettings",
    "Category",
    "Color",
    "Customer",
    "CustomerPayment",
    "Expense",
    "ExpenseCategory",
    "InvoiceItemStockAllocation",
    "Menu",
    "PasswordResetOtp",
    "PaymentMethod",
    "Product",
    "RoleDefaultMenu",
    "SalesInvoice",
    "SalesInvoiceItem",
    "SalesReturn",
    "SalesReturnItem",
    "Size",
    "StockLayer",
    "Tenant",
    "TokenBlacklist",
    "Unit",
    "User",
    "UserMenu",
    "Weight",
]
