"""Module 12: sales returns and wastage. Logic lives in services/return_service.py."""

from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status

from app.api.async_session import AsyncSessionRoute
from app.api.deps import DbSession, Paging, require_menu
from app.models import User
from app.schemas.common import ErrorResponse, Page, PageMeta
from app.schemas.sales_return import (
    InvoiceAfterReturn,
    Ref,
    ReturnableItem,
    ReturnableItemsResponse,
    ReturnCreate,
    ReturnDetail,
    ReturnPreview,
    ReturnPreviewLine,
    ReturnPreviewRequest,
    ReturnItemOut,
    ReturnSummary,
    WastageItem,
    WastagePage,
)
from app.services import return_service as service
from app.services.return_service import ReturnView

router = APIRouter(route_class=AsyncSessionRoute)

MenuUser = Annotated[User, Depends(require_menu("Returns"))]
_errors = {code: {"model": ErrorResponse} for code in (401, 403, 404, 409, 422)}


def _summary(view: ReturnView) -> ReturnSummary:
    r, inv = view.sales_return, view.invoice
    return ReturnSummary(
        id=r.id,
        return_no=r.return_no,
        return_date=r.return_date,
        invoice=InvoiceAfterReturn(
            id=inv.id, invoice_no=inv.invoice_no, status=inv.status, payment_status=inv.payment_status, grand_total=inv.grand_total,
            return_amount=inv.return_amount, refund_amount=inv.refund_amount, due_amount=inv.due_amount,
        ),
        customer=Ref(id=view.customer.id, name=view.customer.name),
        return_value=r.return_value,
        due_adjusted_amount=r.due_adjusted_amount,
        refund_amount=r.refund_amount,
        refund_method=Ref(id=view.refund_method.id, name=view.refund_method.name) if view.refund_method else None,
    )


def _detail(view: ReturnView) -> ReturnDetail:
    r = view.sales_return
    return ReturnDetail(
        **_summary(view).model_dump(),
        items=[
            ReturnItemOut(
                id=i.id, invoice_item_id=i.invoice_item_id, product_id=p.id, product_code=p.code, product_name=p.name,
                quantity=i.quantity, return_type=i.return_type, return_value=i.return_value, loss_amount=i.loss_amount,
            )
            for i, p in view.items
        ],
        note=r.note,
        created_by=r.created_by,
        created_at=r.created_at,
    )


@router.get("/invoices/{invoice_id}/returnable-items", response_model=ReturnableItemsResponse, responses=_errors)
def returnable_items(invoice_id: int, user: MenuUser, db: DbSession) -> ReturnableItemsResponse:
    """Which lines of the invoice can still be returned and how much is refunded per unit."""
    invoice, rows = service.returnable_items(db, user.tenant_id, invoice_id)
    return ReturnableItemsResponse(
        invoice_id=invoice.id,
        invoice_no=invoice.invoice_no,
        status=invoice.status,
        due_amount=invoice.due_amount,
        items=[
            ReturnableItem(
                invoice_item_id=item.id, product_id=product.id, product_code=product.code, product_name=product.name,
                sold_quantity=item.quantity, returned_quantity=item.returned_quantity,
                returnable_quantity=item.quantity - item.returned_quantity, unit_return_value=unit_value,
            )
            for item, product, unit_value in rows
        ],
    )


@router.post("/returns/preview", response_model=ReturnPreview, responses=_errors)
def preview_return(body: ReturnPreviewRequest, user: MenuUser, db: DbSession) -> ReturnPreview:
    """Nothing is saved: how much comes off Due and how much is refunded (return summary screen)."""
    split = service.preview(db, user.tenant_id, body)
    return ReturnPreview(
        lines=[ReturnPreviewLine(invoice_item_id=line.invoice_item_id, return_value=value) for line, value in zip(body.items, split.values, strict=True)],
        return_value=split.total,
        due_adjusted_amount=split.due_adjusted,
        refund_amount=split.refund,
        invoice_fully_returned=split.fully_returned,
    )


@router.post("/returns", response_model=ReturnDetail, status_code=status.HTTP_201_CREATED, responses=_errors)
def create_return(body: ReturnCreate, user: MenuUser, db: DbSession) -> ReturnDetail:
    """Items and quantities, each Restock or Wastage. Money comes off Due first, excess is refunded."""
    sales_return = service.create_return(db, user.id, user.tenant_id, body)
    return _detail(service.get_return(db, user.tenant_id, sales_return.id))


@router.get("/returns", response_model=Page[ReturnSummary], responses=_errors)
def list_returns(
    user: MenuUser,
    db: DbSession,
    paging: Paging,
    customer_id: Annotated[int | None, Query()] = None,
    invoice_id: Annotated[int | None, Query()] = None,
    date_from: Annotated[date | None, Query(alias="from")] = None,
    date_to: Annotated[date | None, Query(alias="to")] = None,
) -> Page[ReturnSummary]:
    """List of returns, newest first; filters: customer, invoice, date."""
    views, meta = service.list_returns(
        db, user.tenant_id, page=paging.page, per_page=paging.per_page, customer_id=customer_id, invoice_id=invoice_id,
        date_from=date_from, date_to=date_to,
    )
    return Page[ReturnSummary](items=[_summary(v) for v in views], meta=PageMeta(**meta))


@router.get("/returns/{return_id}", response_model=ReturnDetail, responses=_errors)
def get_return(return_id: int, user: MenuUser, db: DbSession) -> ReturnDetail:
    """A single return with items, loss, and the invoice's current status."""
    return _detail(service.get_return(db, user.tenant_id, return_id))


@router.get("/wastage", response_model=WastagePage, responses=_errors)
def wastage(
    user: MenuUser,
    db: DbSession,
    paging: Paging,
    product_id: Annotated[int | None, Query()] = None,
    date_from: Annotated[date | None, Query(alias="from")] = None,
    date_to: Annotated[date | None, Query(alias="to")] = None,
) -> WastagePage:
    """Wasted products and loss (at actual purchase cost), with total loss for the filter."""
    items, total_loss, meta = service.list_wastage(
        db, user.tenant_id, page=paging.page, per_page=paging.per_page, product_id=product_id, date_from=date_from, date_to=date_to
    )
    return WastagePage(items=[WastageItem(**i) for i in items], total_loss=total_loss, meta=meta)
