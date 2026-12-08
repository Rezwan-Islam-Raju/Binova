"""মডিউল ১৫: রিপোর্টস। লজিক services/report_service.py ও services/analytics.py-তে।

সব রিপোর্টে: `period` = last_7_days (ডিফল্ট) / last_30_days / this_month, অথবা `from` + `to`।
`format=excel` দিলে .xlsx ফাইল।
"""

from datetime import date
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy import select

from app.api.async_session import AsyncSessionRoute
from app.api.deps import DbSession, require_menu
from app.models import BusinessSettings, User
from app.schemas.common import ErrorResponse
from app.schemas.dashboard import PeriodOut
from app.schemas.report import ReportColumn, ReportResponse
from app.services import report_service
from app.services.report_service import Report
from app.utils.dates import resolve_period
from app.utils.excel import build_report_xlsx

router = APIRouter(route_class=AsyncSessionRoute)

MenuUser = Annotated[User, Depends(require_menu("Reports"))]
_errors = {code: {"model": ErrorResponse} for code in (401, 403, 422)}

XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"


def _respond(db: DbSession, user: User, report: Report, fmt: str, slug: str) -> ReportResponse | Response:
    if fmt == "excel":
        business = db.scalar(select(BusinessSettings.business_name).where(BusinessSettings.tenant_id == user.tenant_id)) or ""
        content = build_report_xlsx(report.title, report.period.label, business, report.columns, report.rows, report.totals)
        filename = f"{slug}-{report.period.start}-to-{report.period.end}.xlsx"
        return Response(content, media_type=XLSX, headers={"Content-Disposition": f'attachment; filename="{filename}"'})
    return ReportResponse(
        title=report.title,
        period=PeriodOut(**{"from": report.period.start, "to": report.period.end, "label": report.period.label}),
        columns=[ReportColumn(key=k, label=label) for k, label in report.columns],
        rows=report.rows,
        totals=report.totals,
    )


def _make(slug: str, summary: str):  # type: ignore[no-untyped-def]
    builder = report_service.REPORTS[slug]

    def endpoint(
        user: MenuUser,
        db: DbSession,
        period: Annotated[Literal["last_7_days", "last_30_days", "this_month"] | None, Query()] = None,
        date_from: Annotated[date | None, Query(alias="from")] = None,
        date_to: Annotated[date | None, Query(alias="to")] = None,
        fmt: Annotated[Literal["json", "excel"], Query(alias="format")] = "json",
    ) -> ReportResponse | Response:
        report = builder(db, user.tenant_id, resolve_period(period, date_from, date_to))
        return _respond(db, user, report, fmt, slug)

    endpoint.__name__ = f"report_{slug.replace('-', '_')}"
    router.add_api_route(
        f"/{slug}",
        endpoint,
        methods=["GET"],
        response_model=ReportResponse,
        summary=summary,
        description=(
            f"{summary}। `period` = last_7_days (ডিফল্ট) / last_30_days / this_month, অথবা `from` + `to` (YYYY-MM-DD)। "
            "`format=excel` দিলে .xlsx ফাইল (বিজনেসের নাম ও পিরিয়ডসহ)।"
        ),
        responses={200: {"content": {XLSX: {}}}, **_errors},
    )


_make("sales", "Sales report (day by day)")
_make("profit-loss", "Profit & loss (FIFO COGS, expenses, wastage)")
_make("due", "Due report (invoices with money still due)")
_make("stock", "Stock report (stock in, sold, current stock and FIFO value)")
_make("expenses", "Expense report (by category)")
