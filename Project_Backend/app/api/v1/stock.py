"""Module 8: stock (FIFO). Requests and responses only; logic lives in services/stock_service.py."""

from datetime import date
from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status

from app.api.async_session import AsyncSessionRoute
from app.api.deps import DbSession, Paging, require_menu
from app.models import User
from app.schemas.common import ErrorResponse, Page, PageMeta
from app.schemas.stock import ProductRef, StockItem, StockLayerCreate, StockLayerResponse, StockLayerUpdate
from app.services import stock_service as service
from app.services.product_service import ProductView
from app.services.stock_service import LayerView

router = APIRouter(route_class=AsyncSessionRoute)

MenuUser = Annotated[User, Depends(require_menu("Stock"))]
_errors = {code: {"model": ErrorResponse} for code in (401, 403, 404, 409, 422)}


def _layer_out(view: LayerView) -> StockLayerResponse:
    layer, product = view.layer, view.product
    return StockLayerResponse(
        id=layer.id,
        product=ProductRef(id=product.id, code=product.code, name=product.name),
        purchase_unit_cost=layer.purchase_unit_cost,
        quantity=layer.quantity,
        remaining_quantity=layer.remaining_quantity,
        sold_quantity=layer.quantity - layer.remaining_quantity,
        stock_date=layer.stock_date,
        is_locked=layer.remaining_quantity < layer.quantity,
        created_by=layer.created_by,
        created_at=layer.created_at,
    )


def _stock_out(view: ProductView, lowest: Decimal) -> StockItem:
    p = view.product
    return StockItem(
        product_id=p.id,
        code=p.code,
        name=p.name,
        category=p.category.name,
        unit=p.unit.name if p.unit else None,
        status=p.status,
        stock=view.stock,
        lowest_quantity=lowest,
        is_low_stock=view.is_low_stock,
    )


def _stock_page(items: list[ProductView], meta: dict[str, int], lowest: Decimal) -> Page[StockItem]:
    return Page[StockItem](items=[_stock_out(v, lowest) for v in items], meta=PageMeta(**meta))


# ---------- Current stock ----------


@router.get("", response_model=Page[StockItem], responses=_errors)
def stock_list(
    user: MenuUser, db: DbSession, paging: Paging, category_id: Annotated[int | None, Query()] = None
) -> Page[StockItem]:
    """Current stock per product (sum of remaining across all layers)."""
    items, meta, lowest = service.current_stock(
        db, user.tenant_id, page=paging.page, per_page=paging.per_page, search=paging.search, category_id=category_id, low_only=False
    )
    return _stock_page(items, meta, lowest)


@router.get("/low", response_model=Page[StockItem], responses=_errors)
def low_stock(
    user: MenuUser, db: DbSession, paging: Paging, category_id: Annotated[int | None, Query()] = None
) -> Page[StockItem]:
    """Stock at or below the Lowest Quantity in business settings."""
    items, meta, lowest = service.current_stock(
        db, user.tenant_id, page=paging.page, per_page=paging.per_page, search=paging.search, category_id=category_id, low_only=True
    )
    return _stock_page(items, meta, lowest)


# ---------- Layers (stock in) ----------


@router.get("/layers", response_model=Page[StockLayerResponse], responses=_errors)
def list_layers(
    user: MenuUser,
    db: DbSession,
    paging: Paging,
    product_id: Annotated[int | None, Query()] = None,
    date_from: Annotated[date | None, Query(alias="from")] = None,
    date_to: Annotated[date | None, Query(alias="to")] = None,
) -> Page[StockLayerResponse]:
    """Stock history (Stock In), newest date first."""
    views, meta = service.list_layers(
        db, user.tenant_id, page=paging.page, per_page=paging.per_page, product_id=product_id, date_from=date_from, date_to=date_to
    )
    return Page[StockLayerResponse](items=[_layer_out(v) for v in views], meta=PageMeta(**meta))


@router.post("/layers", response_model=StockLayerResponse, status_code=status.HTTP_201_CREATED, responses=_errors)
def add_stock(body: StockLayerCreate, user: MenuUser, db: DbSession) -> StockLayerResponse:
    """New FIFO layer; remaining_quantity = quantity."""
    return _layer_out(service.add_stock(db, user.id, user.tenant_id, **body.model_dump()))


@router.get("/layers/{layer_id}", response_model=StockLayerResponse, responses=_errors)
def get_layer(layer_id: int, user: MenuUser, db: DbSession) -> StockLayerResponse:
    """A single stock layer; `is_locked` = sales have started."""
    return _layer_out(service.get_layer(db, user.tenant_id, layer_id))


@router.patch("/layers/{layer_id}", response_model=StockLayerResponse, responses=_errors)
def update_layer(layer_id: int, body: StockLayerUpdate, user: MenuUser, db: DbSession) -> StockLayerResponse:
    """Only unsold layers; 409 `layer_locked` once sales start."""
    return _layer_out(service.update_layer(db, user.tenant_id, layer_id, body.model_dump(exclude_unset=True)))


@router.delete("/layers/{layer_id}", status_code=status.HTTP_204_NO_CONTENT, responses=_errors)
def delete_layer(layer_id: int, user: MenuUser, db: DbSession) -> None:
    """Only unsold layers; 409 `layer_locked` once sales start."""
    service.delete_layer(db, user.tenant_id, layer_id)
