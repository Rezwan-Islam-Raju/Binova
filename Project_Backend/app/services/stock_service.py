"""Business logic for stock (Module 8, FIFO).

Rules:
- Adding stock = new layer, remaining_quantity = quantity
- Sales are taken from the oldest layer first (stock_date, then id)
- Once any quantity has been sold from a layer (remaining < quantity), it can't be Edited / Deleted anymore
- Low stock = current stock ≤ business settings Lowest Quantity

allocate_fifo() and restore_to_layer() will be used by invoices (Sprint 9) and returns (Sprint 11).
These two don't commit; the caller commits in their own transaction.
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

# ---------- FIFO: sales and returns ----------


@dataclass(frozen=True)
class Allocation:
    """How much quantity went from which layer, at which purchase cost (COGS)."""

    stock_layer_id: int
    quantity: Decimal
    unit_cost: Decimal


def allocate_fifo(db: Session, tenant_id: int, product_id: int, quantity: Decimal) -> list[Allocation]:
    """Oldest layers first: reduce each layer's remaining until the full quantity is covered.

    Layers are locked with `FOR UPDATE`, so two sales at the same time can't take the same stock.
    If stock is insufficient, nothing changes; returns 409 `insufficient_stock`.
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
    """Restock return: stock goes back to the original layer (not more than the layer's quantity)."""
    layer = db.scalar(
        select(StockLayer).where(StockLayer.id == stock_layer_id, StockLayer.tenant_id == tenant_id).with_for_update()
    )
    if layer is None:
        raise AppError(404, "not_found", "Stock layer not found.")
    if quantity <= 0 or layer.remaining_quantity + quantity > layer.quantity:
        raise AppError(409, "invalid_restock", "Can't return more than was taken from this stock layer.")
    layer.remaining_quantity += quantity
    db.flush()


# ---------- Layers (stock in) ----------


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
    """Stock history (Stock In): newest date first."""
    stmt = select(StockLayer).where(StockLayer.tenant_id == tenant_id).options(selectinload(StockLayer.product))
    if product_id is not None:
        stmt = stmt.where(StockLayer.product_id == product_id)
    if date_from is not None:
        stmt = stmt.where(StockLayer.stock_date >= date_from)
    if date_to is not None:
        stmt = stmt.where(StockLayer.stock_date <= date_to)
    layers, meta = paginate(db, stmt.order_by(StockLayer.stock_date.desc(), StockLayer.id.desc()), page=page, per_page=per_page)
    return [LayerView(layer, layer.product) for layer in layers], meta


# ---------- Current stock and low stock ----------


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
    """Stock per product; calculation is the same as product_service (in a single place)."""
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
