"""Reports as Excel (.xlsx) files. All reports share the same shape, so one function suffices."""

from datetime import date
from decimal import Decimal
from io import BytesIO
from typing import Any

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

HEADER_FILL = PatternFill("solid", fgColor="121110")
HEADER_FONT = Font(bold=True, color="E8E3DB")
TOTAL_FONT = Font(bold=True)
MONEY_FORMAT = "#,##0.00"


def build_report_xlsx(title: str, period_label: str, business_name: str, columns: list[tuple[str, str]],
                      rows: list[dict[str, Any]], totals: dict[str, Any]) -> bytes:
    wb = Workbook()
    ws = wb.active
    ws.title = title[:31]

    ws.append([business_name])
    ws.append([title])
    ws.append([f"Period: {period_label}"])
    ws["A1"].font = Font(bold=True, size=13)
    ws["A2"].font = Font(bold=True, size=12)
    ws.append([])

    ws.append([label for _, label in columns])
    header_row = ws.max_row
    for cell in ws[header_row]:
        cell.fill, cell.font = HEADER_FILL, HEADER_FONT

    def write(values: list[Any], bold: bool = False) -> None:
        ws.append([float(v) if isinstance(v, Decimal) else v for v in values])
        for cell, value in zip(ws[ws.max_row], values, strict=False):
            if isinstance(value, Decimal):
                cell.number_format = MONEY_FORMAT
                cell.alignment = Alignment(horizontal="right")
            elif isinstance(value, date):
                cell.number_format = "dd mmm yyyy"
            if bold:
                cell.font = TOTAL_FONT

    for row in rows:
        write([row.get(key) for key, _ in columns])
    # Write the totals row only when at least one column has a total (not present in reports like P&L)
    if any(key in totals for key, _ in columns[1:]):
        first_key = columns[0][0]
        write([("Total" if key == first_key else totals.get(key)) for key, _ in columns], bold=True)

    for index, (key, label) in enumerate(columns, start=1):
        longest = max([len(label)] + [len(str(r.get(key, ""))) for r in rows])
        ws.column_dimensions[get_column_letter(index)].width = min(max(longest + 2, 10), 48)
    ws.freeze_panes = ws.cell(row=header_row + 1, column=1)

    buffer = BytesIO()
    wb.save(buffer)
    return buffer.getvalue()
