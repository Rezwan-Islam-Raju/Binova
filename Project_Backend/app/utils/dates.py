"""Dates: "today" is always in the business timezone (APP_TIMEZONE), not the container's UTC."""

from dataclasses import dataclass
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

from app.core.config import settings


def today() -> date:
    return datetime.now(ZoneInfo(settings.APP_TIMEZONE)).date()


@dataclass(frozen=True)
class Period:
    start: date
    end: date
    label: str


PERIOD_LABELS = {
    "today": "Today",
    "week": "This week",
    "month": "This month",
    "last_7_days": "Last 7 days",
    "last_30_days": "Last 30 days",
    "this_month": "This month",
}


def resolve_period(name: str | None, date_from: date | None = None, date_to: date | None = None, default: str = "last_7_days") -> Period:
    """Date bounds (inclusive) from a period name or From–To.

    today · week (Monday through today) · month / this_month (1st through today) ·
    last_7_days · last_30_days (including today) · or from + to (custom)
    """
    now = today()
    if date_from or date_to:
        start, end = date_from or date(2000, 1, 1), date_to or now
        if start > end:
            from app.core.errors import AppError

            raise AppError(422, "invalid_period", "'from' must be on or before 'to'.")
        return Period(start, end, f"{start:%d %b %Y} – {end:%d %b %Y}")

    key = name or default
    if key == "today":
        start = now
    elif key == "week":
        start = now - timedelta(days=now.weekday())
    elif key in ("month", "this_month"):
        start = now.replace(day=1)
    elif key == "last_7_days":
        start = now - timedelta(days=6)
    elif key == "last_30_days":
        start = now - timedelta(days=29)
    else:
        from app.core.errors import AppError

        raise AppError(422, "invalid_period", f"Unknown period '{key}'.")
    return Period(start, now, PERIOD_LABELS[key])
