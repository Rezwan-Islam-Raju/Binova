"""টাকার হিসাব: সবসময় Decimal, দুই দশমিকে রাউন্ড (0.5 উপরে)।"""

from decimal import ROUND_HALF_UP, Decimal

CENT = Decimal("0.01")
ZERO = Decimal("0.00")


def money(value: Decimal | int | str) -> Decimal:
    """যেকোনো মান টাকায়: Decimal("12.345") → 12.35"""
    return Decimal(value).quantize(CENT, rounding=ROUND_HALF_UP)


def format_money(value: Decimal, currency: str = "BDT") -> str:
    """PDF / রিপোর্টে দেখানোর জন্য: BDT 12,450.00"""
    return f"{currency} {money(value):,.2f}"
