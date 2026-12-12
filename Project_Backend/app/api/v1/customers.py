"""Module 9: customers. Requests and responses only; logic lives in services/customer_service.py."""

from typing import Annotated

from fastapi import APIRouter, Depends, status

from app.api.async_session import AsyncSessionRoute
from app.api.deps import DbSession, Paging, require_menu
from app.models import User
from app.schemas.common import ErrorResponse, Page, PageMeta
from app.schemas.customer import (
    CustomerCreate,
    CustomerInvoiceSummary,
    CustomerPaymentSummary,
    CustomerResponse,
    CustomerUpdate,
)
from app.services import customer_service as service

router = APIRouter(route_class=AsyncSessionRoute)

MenuUser = Annotated[User, Depends(require_menu("Customers"))]
_errors = {code: {"model": ErrorResponse} for code in (401, 403, 404, 409, 422)}


def _page(items: list, meta: dict[str, int]) -> Page[CustomerResponse]:
    return Page[CustomerResponse](items=[CustomerResponse.model_validate(c) for c in items], meta=PageMeta(**meta))


@router.get("", response_model=Page[CustomerResponse], responses=_errors)
def list_customers(user: MenuUser, db: DbSession, paging: Paging) -> Page[CustomerResponse]:
    """search = name or phone. Walk-in first, then by name."""
    return _page(*service.list_customers(db, user.tenant_id, page=paging.page, per_page=paging.per_page, search=paging.search))


@router.post("", response_model=CustomerResponse, status_code=status.HTTP_201_CREATED, responses=_errors)
def create_customer(body: CustomerCreate, user: MenuUser, db: DbSession) -> CustomerResponse:
    """New customer; phone is unique per tenant (409)."""
    return CustomerResponse.model_validate(service.create_customer(db, user.tenant_id, name=body.name, phone=body.phone))


# /due before /{customer_id}
@router.get("/due", response_model=Page[CustomerResponse], responses=_errors)
def due_customers(user: MenuUser, db: DbSession, paging: Paging) -> Page[CustomerResponse]:
    """Customers with a Due, highest first."""
    return _page(*service.list_due_customers(db, user.tenant_id, page=paging.page, per_page=paging.per_page))


@router.get("/{customer_id}", response_model=CustomerResponse, responses=_errors)
def get_customer(customer_id: int, user: MenuUser, db: DbSession) -> CustomerResponse:
    """A single customer, with Total Sale / Paid / Due."""
    return CustomerResponse.model_validate(service.get_customer(db, user.tenant_id, customer_id))


@router.patch("/{customer_id}", response_model=CustomerResponse, responses=_errors)
def update_customer(customer_id: int, body: CustomerUpdate, user: MenuUser, db: DbSession) -> CustomerResponse:
    """Name and phone. Total Sale / Paid / Due are computed by the system, not changed here."""
    customer = service.update_customer(db, user.tenant_id, customer_id, body.model_dump(exclude_unset=True))
    return CustomerResponse.model_validate(customer)


@router.delete("/{customer_id}", status_code=status.HTTP_204_NO_CONTENT, responses=_errors)
def delete_customer(customer_id: int, user: MenuUser, db: DbSession) -> None:
    """Walk-in or customers with invoices cannot be deleted (409)."""
    service.delete_customer(db, user.tenant_id, customer_id)


@router.get("/{customer_id}/invoices", response_model=Page[CustomerInvoiceSummary], responses=_errors)
def customer_invoices(customer_id: int, user: MenuUser, db: DbSession, paging: Paging) -> Page[CustomerInvoiceSummary]:
    """All invoices of the customer, newest first."""
    items, meta = service.customer_invoices(db, user.tenant_id, customer_id, page=paging.page, per_page=paging.per_page)
    return Page[CustomerInvoiceSummary](items=[CustomerInvoiceSummary.model_validate(i) for i in items], meta=PageMeta(**meta))


@router.get("/{customer_id}/payments", response_model=Page[CustomerPaymentSummary], responses=_errors)
def customer_payments(customer_id: int, user: MenuUser, db: DbSession, paging: Paging) -> Page[CustomerPaymentSummary]:
    """Customer payment history, newest first."""
    items, meta = service.customer_payments(db, user.tenant_id, customer_id, page=paging.page, per_page=paging.per_page)
    return Page[CustomerPaymentSummary](items=[CustomerPaymentSummary(**i) for i in items], meta=PageMeta(**meta))
