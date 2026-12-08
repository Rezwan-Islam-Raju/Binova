"""স্টকের বিজনেস লজিক (মডিউল ৮, FIFO)।

নিয়ম:
- স্টক যোগ = নতুন লেয়ার, remaining_quantity = quantity
- বিক্রি হয় সবচেয়ে পুরনো লেয়ার থেকে আগে (stock_date, তারপর id)
- কোনো লেয়ার থেকে একবারও বিক্রি হলে (remaining < quantity) সেটা আর Edit / Delete নয়
- লো স্টক = বর্তমান স্টক ≤ বিজনেস সেটিংসের Lowest Quantity

allocate_fifo() আর restore_to_layer() ইনভয়েস (স্প্রিন্ট 9) ও রিটার্ন (স্প্রিন্ট 11) ব্যবহার করবে।
এ দুটো commit করে না; যে ডাকে, সে নিজের ট্রানজেকশনে commit করে।
"""

from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.errors import AppError
from app.models import Product, StockLayer
from app.services import product_service
from app.services.common import get_or_404, paginate

# ---------- FIFO: বিক্রি ও ফেরত ----------


@dataclass(frozen=True)
class Allocation:
    """একটা লেয়ার থেকে কত পরিমাণ, কোন ক্রয়মূল্যে গেল (COGS)।"""

    stock_layer_id: int
    quantity: Decimal
    unit_cost: Decimal


def allocate_fifo(db: Session, tenant_id: int, product_id: int, quantity: Decimal) -> list[Allocation]:
    """পুরনো লেয়ার আগে: যতক্ষণ না পুরো পরিমাণ মেলে, লেয়ারের remaining কমায়।

    লেয়ারগুলো `FOR UPDATE` দিয়ে লক হয়, তাই একসাথে দুটো বিক্রি একই স্টক নিতে পারে না।
    স্টক কম হলে কিছুই বদলায় না, 409 `insufficient_stock`।
    """
    if quantity <= 0:
        raise AppError(422, "invalid_quantity", "Quantity must be more than 0.")

    layers = list(
        db.scalars(
            select(StockLayer)
            .where(StockLayer.tenant_id == tenant_id, StockLayer.product_id == product_id, StockLayer.remaining_quantity > 0)
            .order_by(StockLayer.stock_date, StockLayer.id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )
    )
    available = sum((layer.remaining_quantity for layer in layers), Decimal("0"))
    if available < quantity:
        raise AppError(
            409,
            "insufficient_stock",
            "Not enough stock for this product.",
            {"product_id": product_id, "requested": str(quantity), "available": str(available)},
        )

    allocations: list[Allocation] = []
    left = quantity
    for layer in layers:
        if left <= 0:
            break
        take = min(layer.remaining_quantity, left)
        layer.remaining_quantity -= take
        left -= take
        allocations.append(Allocation(layer.id, take, layer.purchase_unit_cost))
    db.flush()
    return allocations


def restore_to_layer(db: Session, tenant_id: int, stock_layer_id: int, quantity: Decimal) -> None:
    """Restock রিটার্ন: স্টক মূল লেয়ারে ফেরত (লেয়ারের quantity-র বেশি নয়)।"""
    layer = db.scalar(
        select(StockLayer).where(StockLayer.id == stock_layer_id, StockLayer.tenant_id == tenant_id).with_for_update()
    )
    if layer is None:
        raise AppError(404, "not_found", "Stock layer not found.")
    if quantity <= 0 or layer.remaining_quantity + quantity > layer.quantity:
        raise AppError(409, "invalid_restock", "Can't return more than was taken from this stock layer.")
    layer.remaining_quantity += quantity
    db.flush()


# ---------- লেয়ার (স্টক ইন) ----------


@dataclass(frozen=True)
class LayerView:
    layer: StockLayer
    product: Product


def _get_layer(db: Session, tenant_id: int, layer_id: int, *, lock: bool = False) -> StockLayer:
    stmt = select(StockLayer).where(StockLayer.id == layer_id, StockLayer.tenant_id == tenant_id)
    if lock:
        stmt = stmt.with_for_update()
    layer = db.scalar(stmt)
    if layer is None:
        raise AppError(404, "not_found", "Stock layer not found.")
    return layer


def _ensure_unsold(layer: StockLayer, action: str) -> None:
    if layer.remaining_quantity < layer.quantity:
        raise AppError(409, "layer_locked", f"Stock from this layer has already been sold, so it can't be {action}.")


def add_stock(db: Session, user_id: int, tenant_id: int, *, product_id: int, purchase_unit_cost: Decimal, quantity: Decimal, stock_date: date) -> LayerView:
    product = get_or_404(db, Product, product_id, tenant_id, "Product")
    layer = StockLayer(
        tenant_id=tenant_id,
        product_id=product.id,
        purchase_unit_cost=purchase_unit_cost,
        quantity=quantity,
        remaining_quantity=quantity,
        stock_date=stock_date,
        created_by=user_id,
    )
    db.add(layer)
    db.commit()
    db.refresh(layer)
    return LayerView(layer, product)


def get_layer(db: Session, tenant_id: int, layer_id: int) -> LayerView:
    layer = _get_layer(db, tenant_id, layer_id)
    return LayerView(layer, layer.product)


def update_layer(db: Session, tenant_id: int, layer_id: int, changes: dict[str, Any]) -> LayerView:
    layer = _get_layer(db, tenant_id, layer_id, lock=True)
    _ensure_unsold(layer, "edited")
    for field in ("purchase_unit_cost", "stock_date"):
        if changes.get(field) is not None:
            setattr(layer, field, changes[field])
    if changes.get("quantity") is not None:
        layer.quantity = changes["quantity"]
        layer.remaining_quantity = changes["quantity"]
    db.commit()
    db.refresh(layer)
    return LayerView(layer, layer.product)


def delete_layer(db: Session, tenant_id: int, layer_id: int) -> None:
    layer = _get_layer(db, tenant_id, layer_id, lock=True)
    _ensure_unsold(layer, "deleted")
    db.delete(layer)
    db.commit()


def list_layers(
    db: Session,
    tenant_id: int,
    *,
    page: int,
    per_page: int,
    product_id: int | None,
    date_from: date | None,
    date_to: date | None,
) -> tuple[list[LayerView], dict[str, int]]:
    """স্টক হিস্ট্রি (Stock In): নতুন তারিখ আগে।"""
    stmt = select(StockLayer).where(StockLayer.tenant_id == tenant_id).options(selectinload(StockLayer.product))
    if product_id is not None:
        stmt = stmt.where(StockLayer.product_id == product_id)
    if date_from is not None:
        stmt = stmt.where(StockLayer.stock_date >= date_from)
    if date_to is not None:
        stmt = stmt.where(StockLayer.stock_date <= date_to)
    layers, meta = paginate(db, stmt.order_by(StockLayer.stock_date.desc(), StockLayer.id.desc()), page=page, per_page=per_page)
    return [LayerView(layer, layer.product) for layer in layers], meta


# ---------- বর্তমান স্টক ও লো স্টক ----------


def current_stock(
    db: Session,
    tenant_id: int,
    *,
    page: int,
    per_page: int,
    search: str | None,
    category_id: int | None,
    low_only: bool,
) -> tuple[list[product_service.ProductView], dict[str, int], Decimal]:
    """প্রোডাক্ট অনুযায়ী স্টক; হিসাব product_service-এর সাথে একই (একটাই জায়গায়)।"""
    items, meta = product_service.list_products(
        db,
        tenant_id,
        page=page,
        per_page=per_page,
        search=search,
        category_id=category_id,
        status=None,
        low_stock=True if low_only else None,
    )
    return items, meta, product_service.lowest_quantity(db, tenant_id)
