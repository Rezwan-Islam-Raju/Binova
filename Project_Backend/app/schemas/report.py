"""রিপোর্ট (মডিউল ১৫): সব রিপোর্ট একই আকারে।"""

from typing import Any

from pydantic import BaseModel

from app.schemas.dashboard import PeriodOut


class ReportColumn(BaseModel):
    key: str
    label: str


class ReportResponse(BaseModel):
    title: str
    period: PeriodOut
    columns: list[ReportColumn]
    rows: list[dict[str, Any]]
    totals: dict[str, Any]
