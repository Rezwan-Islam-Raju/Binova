"""মডিউল ১০: সেলস ইনভয়েস। শুধু রিকোয়েস্ট ও রেসপন্স; লজিক services/invoice_service.py-তে।"""

from datetime import date
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Query, Response, status

from app.api.async_session import AsyncSessionRoute
from app.api.deps import DbSession, Paging, require_any_menu, require_menu
from app.models import Customer, SalesInvoice, User
from app.schemas.common import ErrorResponse, Page, PageMeta
from app.schemas.invoice import (
    InvoiceCreate,
    InvoiceDetail,
    InvoiceLineOut,
    InvoicePaymentOut,
    InvoicePreviewRequest,
    InvoiceStatus,
    InvoiceSummary,
    InvoiceTotals,
    InvoiceUpdate,
    LineTotals,
    PaymentStatus,
    Ref,
)
from app.services import invoice_service as service
from app.services.invoice_service import InvoiceView
from app.utils.money import ZERO
from app.utils.pdf import PdfInvoice, PdfLine, build_invoice_pdf

router = APIRouter(route_class=AsyncSessionRoute)

MenuUser = Annotated[User, Depends(require_menu("Sales invoices"))]
# তালিকা Returns মেনুতেও: রিটার্নের প্রথম ধাপে ইনভয়েস বাছাই (ফ্রন্টএন্ড স্প্রিন্ট ১১)
ListUser = Annotated[User, Depends(require_any_menu("Sales invoices", "Returns"))]
_errors = {code: {"model": ErrorResponse} for code in (401, 403, 404, 409, 422)}


def _summary(invoice: SalesInvoice, customer: Customer) -> InvoiceSummary:
    return InvoiceSummary(
        id=invoice.id,
        invoice_no=invoice.invoice_no,
        invoice_date=invoice.invoice_date,
        customer=Ref(id=customer.id, name=customer.name),
        status=invoice.status,
        payment_status=invoice.payment_status,
        grand_total=invoice.grand_total,
        paid_amount=invoice.paid_amount,
        due_amount=invoice.due_amount,
    )


def _detail(view: InvoiceView) -> InvoiceDetail:
    inv = view.invoice
    lines = [
        InvoiceLineOut(
            id=item.id,
            product_id=item.product_id,
            product_code=item.product.code,
            product_name=item.product.name,
            quantity=item.quantity,
            unit_price=item.unit_price,
            line_gross=item.line_gross,
            line_discount_amount=item.line_discount_amount,
            line_total=item.line_total,
            returned_quantity=item.returned_quantity,
            cost_of_goods=view.item_costs.get(item.id) if inv.status != "draft" else None,
        )
        for item in view.items
    ]
    cogs = sum((view.item_costs.get(item.id, ZERO) for item in view.items), ZERO) if inv.status != "draft" else None
    return InvoiceDetail(
        **_summary(inv, view.customer).model_dump(),
        lines=lines,
        sub_total=inv.sub_total,
        invoice_discount_amount=inv.invoice_discount_amount,
        taxable_amount=inv.taxable_amount,
        vat_rate=inv.vat_rate,
        vat_amount=inv.vat_amount,
        return_amount=inv.return_amount,
        refund_amount=inv.refund_amount,
        cost_of_goods=cogs,
        note=inv.note,
        completed_at=inv.completed_at,
        created_by=inv.created_by,
        created_at=inv.created_at,
        payments=[InvoicePaymentOut(id=p.id, amount=p.amount, payment_method=m, payment_date=p.payment_date) for p, m in view.payments],
    )


@router.get("", response_model=Page[InvoiceSummary], responses=_errors)
def list_invoices(
    user: ListUser,
    db: DbSession,
    paging: Paging,
    invoice_status: Annotated[InvoiceStatus | None, Query(alias="status")] = None,
    payment_status: Annotated[PaymentStatus | None, Query()] = None,
    customer_id: Annotated[int | None, Query()] = None,
    date_from: Annotated[date | None, Query(alias="from")] = None,
    date_to: Annotated[date | None, Query(alias="to")] = None,
) -> Page[InvoiceSummary]:
    """search = ইনভয়েস নম্বর বা কাস্টমারের নাম; নতুন তারিখ আগে।"""
    rows, meta = service.list_invoices(
        db, user.tenant_id, page=paging.page, per_page=paging.per_page, search=paging.search, status=invoice_status,
        payment_status=payment_status, customer_id=customer_id, date_from=date_from, date_to=date_to,
    )
    return Page[InvoiceSummary](items=[_summary(i, c) for i, c in rows], meta=PageMeta(**meta))


@router.post("/preview", response_model=InvoiceTotals, responses=_errors)
def preview_invoice(body: InvoicePreviewRequest, user: MenuUser, db: DbSession) -> InvoiceTotals:
    """কিছু সেভ না করে Sub Total → Taxable → VAT → Grand Total হিসাব।"""
    totals = service.preview(db, user.tenant_id, body.lines, body.invoice_discount_amount)
    return InvoiceTotals(
        lines=[LineTotals(**line.__dict__) for line in totals.lines],
        sub_total=totals.sub_total,
        invoice_discount_amount=totals.invoice_discount_amount,
        taxable_amount=totals.taxable_amount,
        vat_rate=totals.vat_rate,
        vat_amount=totals.vat_amount,
        grand_total=totals.grand_total,
    )


@router.post("", response_model=InvoiceDetail, status_code=status.HTTP_201_CREATED, responses=_errors)
def create_invoice(body: InvoiceCreate, user: MenuUser, db: DbSession) -> InvoiceDetail:
    """নতুন Draft ইনভয়েস; নম্বর (INV-0001…) ও সব হিসাব ব্যাকএন্ডে। স্টক এখনও কাটে না।"""
    return _detail(service.create_draft(db, user.id, user.tenant_id, body))


@router.get("/{invoice_id}", response_model=InvoiceDetail, responses=_errors)
def get_invoice(invoice_id: int, user: MenuUser, db: DbSession) -> InvoiceDetail:
    """পুরো ইনভয়েস: লাইন, প্রতিটা লাইনের COGS (Completed হলে), পেমেন্ট।"""
    return _detail(service.get_invoice(db, user.tenant_id, invoice_id))


@router.patch("/{invoice_id}", response_model=InvoiceDetail, responses=_errors)
def update_invoice(invoice_id: int, body: InvoiceUpdate, user: MenuUser, db: DbSession) -> InvoiceDetail:
    """Draft ইনভয়েস পুরোপুরি বদলে সেভ (লাইনসহ); Completed হলে 409।"""
    return _detail(service.update_draft(db, user.tenant_id, invoice_id, body))


@router.delete("/{invoice_id}", status_code=status.HTTP_204_NO_CONTENT, responses=_errors)
def delete_invoice(invoice_id: int, user: MenuUser, db: DbSession) -> None:
    """শুধু Draft; Completed হলে 409।"""
    service.delete_draft(db, user.tenant_id, invoice_id)


@router.post("/{invoice_id}/complete", response_model=InvoiceDetail, responses=_errors)
def complete_invoice(invoice_id: int, user: MenuUser, db: DbSession) -> InvoiceDetail:
    """Draft → Completed: FIFO-তে স্টক কাটে, COGS রেকর্ড হয়, কাস্টমারের হিসাব আপডেট।
    স্টক কম হলে 409 `insufficient_stock` এবং কিছুই বদলায় না।"""
    return _detail(service.complete(db, user.tenant_id, invoice_id))


@router.get(
    "/{invoice_id}/pdf",
    responses={200: {"content": {"application/pdf": {}}}, **_errors},
    response_class=Response,
)
def invoice_pdf(
    invoice_id: int,
    user: MenuUser,
    db: DbSession,
    layout: Annotated[Literal["standard", "thermal"] | None, Query(description="না দিলে বিজনেস সেটিংসের Invoice Type")] = None,
) -> Response:
    """ইনভয়েস PDF; `layout` না দিলে বিজনেস সেটিংসের Invoice Type (standard = A4, thermal = ৮০ মিমি)।"""
    view, settings = service.pdf_data(db, user.tenant_id, invoice_id)
    inv = view.invoice
    business_lines = [x for x in (settings.address, settings.phone, settings.email) if x]
    document = PdfInvoice(
        business_name=settings.business_name,
        business_lines=business_lines,
        logo_url=settings.logo_url,
        currency=settings.currency_code,
        invoice_no=inv.invoice_no,
        invoice_date=inv.invoice_date,
        status=inv.status,
        payment_status=inv.payment_status,
        customer_name=view.customer.name,
        customer_phone=view.customer.phone,
        lines=[PdfLine(i.product.name, i.product.code, i.quantity, i.unit_price, i.line_discount_amount, i.line_total) for i in view.items],
        sub_total=inv.sub_total,
        invoice_discount=inv.invoice_discount_amount,
        vat_rate=inv.vat_rate,
        vat_amount=inv.vat_amount,
        grand_total=inv.grand_total,
        paid=inv.paid_amount,
        returned=inv.return_amount,
        refunded=inv.refund_amount,
        due=inv.due_amount,
        note=inv.note,
        payments=[(p.payment_date, m, p.amount) for p, m in view.payments],
    )
    pdf = build_invoice_pdf(document, layout or settings.invoice_type)
    return Response(pdf, media_type="application/pdf", headers={"Content-Disposition": f'inline; filename="{inv.invoice_no}.pdf"'})
