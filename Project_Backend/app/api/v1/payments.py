"""Module 11: payments. Logic lives in services/payment_service.py.

Sprint 8: payment methods (`/payment-methods`)
Sprint 10: customer payments (`/payments`)
"""

from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status

from app.api.async_session import AsyncSessionRoute
from app.api.deps import AdminUser, CurrentUser, DbSession, Paging, require_menu
from app.models import User
from app.schemas.common import ErrorResponse, Page, PageMeta
from app.schemas.payment import (
    MethodStatus,
    PaymentCreate,
    PaymentInvoiceState,
    PaymentMethodCreate,
    PaymentMethodResponse,
    PaymentMethodUpdate,
    PaymentRef,
    PaymentResponse,
    PaymentUpdate,
)
from app.services import payment_service as service
from app.services.payment_service import PaymentView

methods_router = APIRouter(route_class=AsyncSessionRoute)

_errors = {code: {"model": ErrorResponse} for code in (401, 403, 404, 409, 422)}


@methods_router.get("", response_model=list[PaymentMethodResponse], responses=_errors)
def list_payment_methods(
    user: CurrentUser, db: DbSession, method_status: Annotated[MethodStatus | None, Query(alias="status")] = None
) -> list[PaymentMethodResponse]:
    """Everyone needs this when taking payments; `?status=active` returns only active methods."""
    return [PaymentMethodResponse.model_validate(m) for m in service.list_methods(db, user.tenant_id, method_status)]


@methods_router.post("", response_model=PaymentMethodResponse, status_code=status.HTTP_201_CREATED, responses=_errors)
def create_payment_method(body: PaymentMethodCreate, admin: AdminUser, db: DbSession) -> PaymentMethodResponse:
    """New payment method (admin only); name is case-insensitively unique."""
    return PaymentMethodResponse.model_validate(service.create_method(db, admin.tenant_id, body.name))


@methods_router.patch("/{method_id}", response_model=PaymentMethodResponse, responses=_errors)
def update_payment_method(method_id: int, body: PaymentMethodUpdate, admin: AdminUser, db: DbSession) -> PaymentMethodResponse:
    """Name or Active / Inactive. Inactive methods cannot be used for new payments."""
    method = service.update_method(db, admin.tenant_id, method_id, name=body.name, status=body.status)
    return PaymentMethodResponse.model_validate(method)


@methods_router.delete("/{method_id}", status_code=status.HTTP_204_NO_CONTENT, responses=_errors)
def delete_payment_method(method_id: int, admin: AdminUser, db: DbSession) -> None:
    """Cannot delete if used in payments or refunds (409)."""
    service.delete_method(db, admin.tenant_id, method_id)


# ---------- Customer payments (sprint 10) ----------

router = APIRouter(route_class=AsyncSessionRoute)

MenuUser = Annotated[User, Depends(require_menu("Payments"))]


def _out(view: PaymentView) -> PaymentResponse:
    p, inv = view.payment, view.invoice
    return PaymentResponse(
        id=p.id,
        amount=p.amount,
        payment_date=p.payment_date,
        note=p.note,
        payment_method=PaymentRef(id=view.method.id, name=view.method.name),
        customer=PaymentRef(id=view.customer.id, name=view.customer.name),
        invoice=PaymentInvoiceState(
            id=inv.id,
            invoice_no=inv.invoice_no,
            grand_total=inv.grand_total,
            paid_amount=inv.paid_amount,
            due_amount=inv.due_amount,
            payment_status=inv.payment_status,
        ),
        created_by=p.created_by,
        created_at=p.created_at,
    )


@router.get("", response_model=Page[PaymentResponse], responses=_errors)
def list_payments(
    user: MenuUser,
    db: DbSession,
    paging: Paging,
    customer_id: Annotated[int | None, Query()] = None,
    invoice_id: Annotated[int | None, Query()] = None,
    payment_method_id: Annotated[int | None, Query()] = None,
    date_from: Annotated[date | None, Query(alias="from")] = None,
    date_to: Annotated[date | None, Query(alias="to")] = None,
) -> Page[PaymentResponse]:
    """Newest date first."""
    views, meta = service.list_payments(
        db, user.tenant_id, page=paging.page, per_page=paging.per_page, customer_id=customer_id, invoice_id=invoice_id,
        method_id=payment_method_id, date_from=date_from, date_to=date_to,
    )
    return Page[PaymentResponse](items=[_out(v) for v in views], meta=PageMeta(**meta))


@router.post("", response_model=PaymentResponse, status_code=status.HTTP_201_CREATED, responses=_errors)
def create_payment(body: PaymentCreate, user: MenuUser, db: DbSession) -> PaymentResponse:
    """Payment against an invoice. Only Completed / Returned invoices, not above Due.
    The response includes the invoice's new Paid, Due and payment status."""
    return _out(service.create_payment(db, user.id, user.tenant_id, body))


@router.get("/{payment_id}", response_model=PaymentResponse, responses=_errors)
def get_payment(payment_id: int, user: MenuUser, db: DbSession) -> PaymentResponse:
    """A single payment, with the invoice's current status."""
    return _out(service.get_payment(db, user.tenant_id, payment_id))


@router.patch("/{payment_id}", response_model=PaymentResponse, responses=_errors)
def update_payment(payment_id: int, body: PaymentUpdate, user: MenuUser, db: DbSession) -> PaymentResponse:
    """Amount, method, date or note; invoice and customer totals are recalculated."""
    return _out(service.update_payment(db, user.tenant_id, payment_id, body.model_dump(exclude_unset=True)))


@router.delete("/{payment_id}", status_code=status.HTTP_204_NO_CONTENT, responses=_errors)
def delete_payment(payment_id: int, user: MenuUser, db: DbSession) -> None:
    """Delete the payment; invoice and customer totals are recalculated."""
    service.delete_payment(db, user.tenant_id, payment_id)
