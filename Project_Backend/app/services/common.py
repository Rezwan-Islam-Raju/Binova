"""সব সার্ভিসের কমন হেল্পার।"""

import math
from typing import Any, TypeVar

from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session

from app.core.errors import AppError

T = TypeVar("T")


def paginate(db: Session, stmt: Select[Any], *, page: int, per_page: int) -> tuple[list[Any], dict[str, int]]:
    """যেকোনো select-কে পেজ করে: (items, meta)।"""
    total = db.scalar(select(func.count()).select_from(stmt.order_by(None).subquery())) or 0
    items = list(db.scalars(stmt.limit(per_page).offset((page - 1) * per_page)))
    meta = {"page": page, "per_page": per_page, "total": total, "last_page": max(1, math.ceil(total / per_page))}
    return items, meta


def next_code(db: Session, tenant_id: int, column: Any, prefix: str) -> str:
    """টেন্যান্টের পরের ক্রমিক কোড: PRD-0001, INV-0001 …

    টেন্যান্টের রো `FOR UPDATE` দিয়ে লক হয়, তাই একই টেন্যান্টে একসাথে দুটো তৈরি হলেও একই কোড নয়।
    লক ট্রানজেকশন শেষ (commit / rollback) পর্যন্ত থাকে।
    """
    from app.models import Tenant  # circular import এড়াতে

    db.execute(select(Tenant.id).where(Tenant.id == tenant_id).with_for_update())
    table = column.class_
    number = func.cast(func.substring(column, len(prefix) + 1), type_=table.id.type)
    last = db.scalar(select(func.max(number)).where(table.tenant_id == tenant_id, column.op("~")(f"^{prefix}[0-9]+$")))
    return f"{prefix}{(last or 0) + 1:04d}"


def get_or_404(db: Session, model: type[T], obj_id: int, tenant_id: int, label: str) -> T:
    """নিজের টেন্যান্টের রেকর্ড; অন্য টেন্যান্টের হলে "পাওয়া যায়নি" (অস্তিত্বও প্রকাশ নয়)।"""
    obj = db.get(model, obj_id)
    if obj is None or getattr(obj, "tenant_id", None) != tenant_id:
        raise AppError(404, "not_found", f"{label} not found.")
    return obj
