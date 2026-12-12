"""All v1 routers are registered here."""

from fastapi import APIRouter

from app.api.v1 import attributes, auth, business_settings, categories, customers, dashboard, expenses, invoices, menus, payments, products, reports, returns, stock, users

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["Auth"])
api_router.include_router(users.router, prefix="/users", tags=["Users"])
api_router.include_router(users.roles_router, prefix="/roles", tags=["Users"])
api_router.include_router(menus.router, tags=["Menu permissions"])
api_router.include_router(business_settings.router, prefix="/business-settings", tags=["Business settings"])
api_router.include_router(attributes.router, prefix="/attributes", tags=["Attributes"])
api_router.include_router(categories.router, prefix="/categories", tags=["Categories"])
api_router.include_router(products.router, prefix="/products", tags=["Products"])
api_router.include_router(stock.router, prefix="/stock", tags=["Stock (FIFO)"])
api_router.include_router(customers.router, prefix="/customers", tags=["Customers"])
api_router.include_router(payments.methods_router, prefix="/payment-methods", tags=["Payments"])
api_router.include_router(invoices.router, prefix="/invoices", tags=["Sales invoices"])
api_router.include_router(payments.router, prefix="/payments", tags=["Payments"])
api_router.include_router(returns.router, tags=["Returns & wastage"])
api_router.include_router(expenses.categories_router, prefix="/expense-categories", tags=["Expenses"])
api_router.include_router(expenses.router, prefix="/expenses", tags=["Expenses"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["Dashboard"])
api_router.include_router(reports.router, prefix="/reports", tags=["Reports"])
