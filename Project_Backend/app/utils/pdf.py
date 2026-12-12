"""Invoice PDF: Standard (A4) and Thermal (80 mm receipt).

Only builds the PDF; data comes from services/invoice_service.py (no database access here).
"""

from dataclasses import dataclass, field
from datetime import date
from decimal import Decimal
from io import BytesIO
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Image, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.core.config import settings

INK = colors.HexColor("#121110")
MUTED = colors.HexColor("#655f58")
LINE = colors.HexColor("#d4cec4")
BRAND = colors.HexColor("#ff5c35")


@dataclass
class PdfLine:
    name: str
    code: str
    quantity: Decimal
    unit_price: Decimal
    discount: Decimal
    total: Decimal


@dataclass
class PdfInvoice:
    business_name: str
    business_lines: list[str]
    logo_url: str | None
    currency: str
    invoice_no: str
    invoice_date: date
    status: str
    payment_status: str
    customer_name: str
    customer_phone: str | None
    lines: list[PdfLine]
    sub_total: Decimal
    invoice_discount: Decimal
    vat_rate: Decimal
    vat_amount: Decimal
    grand_total: Decimal
    paid: Decimal
    returned: Decimal
    refunded: Decimal
    due: Decimal
    note: str | None = None
    payments: list[tuple[date, str, Decimal]] = field(default_factory=list)


def _num(value: Decimal) -> str:
    return f"{value:,.2f}"


def _qty(value: Decimal) -> str:
    return f"{value.normalize():f}" if value == value.to_integral() else f"{value:,.3f}".rstrip("0")


def _logo_path(url: str | None) -> Path | None:
    if not url or not url.startswith("/uploads/"):
        return None
    root = Path(settings.UPLOAD_DIR).resolve()
    path = (root / url.removeprefix("/uploads/")).resolve()
    return path if root in path.parents and path.is_file() else None


def _logo(url: str | None, max_w: float, max_h: float) -> Image | None:
    path = _logo_path(url)
    if path is None:
        return None
    try:
        img = Image(str(path))
        scale = min(max_w / img.imageWidth, max_h / img.imageHeight, 1)
        img.drawWidth, img.drawHeight = img.imageWidth * scale, img.imageHeight * scale
        return img
    except Exception:  # if the image is broken, build the PDF without a logo
        return None


def _totals_rows(inv: PdfInvoice) -> list[tuple[str, str]]:
    rows = [("Sub total", _num(inv.sub_total))]
    if inv.invoice_discount:
        rows.append(("Discount", f"- {_num(inv.invoice_discount)}"))
    rows.append((f"VAT ({inv.vat_rate.normalize():f}%)", _num(inv.vat_amount)))
    rows.append((f"Grand total ({inv.currency})", _num(inv.grand_total)))
    if inv.returned:
        rows.append(("Returned", f"- {_num(inv.returned)}"))
    rows.append(("Paid", _num(inv.paid - inv.refunded)))
    rows.append(("Due", _num(inv.due)))
    return rows


# ---------- Standard (A4) ----------


def _standard(inv: PdfInvoice) -> bytes:
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm, topMargin=16 * mm, bottomMargin=16 * mm,
                            title=f"Invoice {inv.invoice_no}", author=inv.business_name)
    styles = getSampleStyleSheet()
    body = ParagraphStyle("body", parent=styles["Normal"], fontName="Helvetica", fontSize=9, leading=12, textColor=INK)
    muted = ParagraphStyle("muted", parent=body, textColor=MUTED)
    title = ParagraphStyle("title", parent=body, fontName="Helvetica-Bold", fontSize=20, leading=24, alignment=TA_RIGHT)
    right = ParagraphStyle("right", parent=body, alignment=TA_RIGHT)

    business = [Paragraph(f"<b>{inv.business_name}</b>", ParagraphStyle("b", parent=body, fontSize=13, leading=16))]
    business += [Paragraph(line, muted) for line in inv.business_lines]
    logo = _logo(inv.logo_url, 40 * mm, 18 * mm)
    left = [logo, Spacer(1, 2 * mm), *business] if logo else business

    heading = "DRAFT INVOICE" if inv.status == "draft" else "INVOICE"
    meta = [
        Paragraph(heading, title),
        Paragraph(f"No: <b>{inv.invoice_no}</b>", right),
        Paragraph(f"Date: {inv.invoice_date:%d %b %Y}", right),
        Paragraph(f"Status: {inv.status.title()} · {inv.payment_status.title()}", right),
    ]
    story = [Table([[left, meta]], colWidths=[100 * mm, 74 * mm], style=[("VALIGN", (0, 0), (-1, -1), "TOP")])]

    customer = f"<b>Bill to:</b> {inv.customer_name}" + (f" · {inv.customer_phone}" if inv.customer_phone else "")
    story += [Spacer(1, 8 * mm), Paragraph(customer, body), Spacer(1, 4 * mm)]

    rows = [["#", "Product", "Qty", "Unit price", "Discount", "Total"]]
    for i, line in enumerate(inv.lines, start=1):
        rows.append([str(i), Paragraph(f"{line.name}<br/><font color='#655f58' size='7'>{line.code}</font>", body),
                     _qty(line.quantity), _num(line.unit_price), _num(line.discount), _num(line.total)])
    table = Table(rows, colWidths=[8 * mm, 74 * mm, 18 * mm, 26 * mm, 22 * mm, 26 * mm], repeatRows=1)
    table.setStyle(TableStyle([
        ("FONT", (0, 0), (-1, 0), "Helvetica-Bold", 8),
        ("FONT", (0, 1), (-1, -1), "Helvetica", 9),
        ("TEXTCOLOR", (0, 0), (-1, 0), MUTED),
        ("LINEBELOW", (0, 0), (-1, 0), 1, INK),
        ("LINEBELOW", (0, 1), (-1, -1), 0.5, LINE),
        ("ALIGN", (2, 0), (-1, -1), "RIGHT"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    story += [table, Spacer(1, 4 * mm)]

    totals = _totals_rows(inv)
    grand_index = next(i for i, (label, _) in enumerate(totals) if label.startswith("Grand total"))
    totals_table = Table(totals, colWidths=[44 * mm, 30 * mm], hAlign="RIGHT")
    totals_table.setStyle(TableStyle([
        ("FONT", (0, 0), (-1, -1), "Helvetica", 9),
        ("ALIGN", (1, 0), (1, -1), "RIGHT"),
        ("FONT", (0, grand_index), (-1, grand_index), "Helvetica-Bold", 10),
        ("LINEABOVE", (0, grand_index), (-1, grand_index), 1, INK),
        ("FONT", (0, -1), (-1, -1), "Helvetica-Bold", 10),
        ("TEXTCOLOR", (0, -1), (-1, -1), BRAND if inv.due > 0 else INK),
    ]))
    story.append(totals_table)

    if inv.payments:
        story += [Spacer(1, 6 * mm), Paragraph("<b>Payments</b>", body)]
        story += [Paragraph(f"{d:%d %b %Y} · {method} · {_num(amount)}", muted) for d, method, amount in inv.payments]
    if inv.note:
        story += [Spacer(1, 6 * mm), Paragraph(f"<b>Note:</b> {inv.note}", body)]
    story += [Spacer(1, 10 * mm), Paragraph("Thank you for your business.", ParagraphStyle("c", parent=muted, alignment=TA_CENTER))]

    doc.build(story)
    return buffer.getvalue()


# ---------- Thermal (80 mm) ----------


def _thermal(inv: PdfInvoice) -> bytes:
    width = 80 * mm
    height = (110 + 9 * len(inv.lines) + 5 * len(inv.payments) + (12 if inv.note else 0) + (20 if inv.logo_url else 0)) * mm
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=(width, height), leftMargin=4 * mm, rightMargin=4 * mm, topMargin=4 * mm, bottomMargin=4 * mm,
                            title=f"Invoice {inv.invoice_no}", author=inv.business_name)
    small = ParagraphStyle("small", fontName="Helvetica", fontSize=7.5, leading=9.5, textColor=INK)
    center = ParagraphStyle("center", parent=small, alignment=TA_CENTER)
    head = ParagraphStyle("head", parent=center, fontName="Helvetica-Bold", fontSize=11, leading=13)
    content_w = width - 8 * mm

    story: list = []
    logo = _logo(inv.logo_url, 30 * mm, 14 * mm)
    if logo:
        logo.hAlign = "CENTER"
        story += [logo, Spacer(1, 1.5 * mm)]
    story += [Paragraph(inv.business_name, head)] + [Paragraph(line, center) for line in inv.business_lines]
    story += [Spacer(1, 2 * mm), Paragraph(("DRAFT · " if inv.status == "draft" else "") + f"{inv.invoice_no} · {inv.invoice_date:%d %b %Y}", center),
              Paragraph(f"Customer: {inv.customer_name}", center), Spacer(1, 2 * mm)]

    rows = [["Item", "Qty", "Total"]]
    for line in inv.lines:
        rows.append([Paragraph(f"{line.name}<br/>@ {_num(line.unit_price)}" + (f" − {_num(line.discount)}" if line.discount else ""), small),
                     _qty(line.quantity), _num(line.total)])
    items = Table(rows, colWidths=[content_w * 0.55, content_w * 0.15, content_w * 0.30])
    items.setStyle(TableStyle([
        ("FONT", (0, 0), (-1, -1), "Helvetica", 7.5),
        ("FONT", (0, 0), (-1, 0), "Helvetica-Bold", 7.5),
        ("LINEBELOW", (0, 0), (-1, 0), 0.6, INK),
        ("LINEBELOW", (0, -1), (-1, -1), 0.6, INK),
        ("ALIGN", (1, 0), (-1, -1), "RIGHT"),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 2),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
    ]))
    story += [items, Spacer(1, 1.5 * mm)]

    totals = Table(_totals_rows(inv), colWidths=[content_w * 0.6, content_w * 0.4])
    totals.setStyle(TableStyle([
        ("FONT", (0, 0), (-1, -1), "Helvetica", 7.5),
        ("ALIGN", (1, 0), (1, -1), "RIGHT"),
        ("FONT", (0, -1), (-1, -1), "Helvetica-Bold", 8.5),
        ("TOPPADDING", (0, 0), (-1, -1), 1),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 1),
    ]))
    story.append(totals)
    for d, method, amount in inv.payments:
        story.append(Paragraph(f"{d:%d %b} · {method} · {_num(amount)}", small))
    if inv.note:
        story += [Spacer(1, 1.5 * mm), Paragraph(inv.note, small)]
    story += [Spacer(1, 3 * mm), Paragraph("Thank you!", center)]

    doc.build(story)
    return buffer.getvalue()


def build_invoice_pdf(invoice: PdfInvoice, invoice_type: str) -> bytes:
    return _thermal(invoice) if invoice_type == "thermal" else _standard(invoice)
