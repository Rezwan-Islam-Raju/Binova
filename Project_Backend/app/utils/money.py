"""Money math: always Decimal, rounded to two decimals (half up)."""

from decimal import ROUND_HALF_UP, Decimal

CENT = Decimal("0.01")
ZERO = Decimal("0.00")


def money(value: Decimal | int | str) -> Decimal:
    """Any value to money: Decimal("12.345") → 12.35"""
    return Decimal(value).quantize(CENT, rounding=ROUND_HALF_UP)


def format_money(value: Decimal, currency: str = "BDT") -> str:
    """For display in PDF / reports: BDT 12,450.00"""
    return f"{currency} {money(value):,.2f}"
