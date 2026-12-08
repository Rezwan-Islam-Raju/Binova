"""তারিখ: "আজ" সবসময় বিজনেসের টাইমজোনে (APP_TIMEZONE), কন্টেইনারের UTC-তে নয়।"""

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
    """পিরিয়ডের নাম বা From–To থেকে তারিখের সীমা (দুই প্রান্তসহ)।

    today · week (সোমবার থেকে আজ) · month / this_month (১ তারিখ থেকে আজ) ·
    last_7_days · last_30_days (আজসহ) · অথবা from + to (custom)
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
