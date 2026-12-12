"""Business logic for products (Module 7).

Rules:
- Code is auto-generated (PRD-0001, PRD-0002 …), unique per tenant; two created at once never get the same code
- Category is required; category and attributes must belong to the same tenant
- Can't be deleted if there are stock layers or sales history
"""

from dataclasses import dataclass
from decimal import Decimal
from typing import Any

from fastapi import UploadFile
from sqlalchemy import Select, func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.core.errors import AppError
from app.models import BusinessSettings, Category, Color, Product, SalesInvoiceItem, Size, StockLayer, Unit
from app.services.common import get_or_404, next_code
from app.utils.file_upload import delete_upload, save_image

CODE_PREFIX = "PRD-"


@dataclass(frozen=True)
class ProductView:
    """Product + current stock + whether it's low stock."""

    product: Product
    stock: Decimal
    is_low_stock: bool


# ---------- Stock and low stock ----------


def stock_subquery() -> Any:
    """Current stock per product: sum of remaining_quantity over all layers."""
    return (
        select(StockLayer.product_id, func.sum(StockLayer.remaining_quantity).label("stock"))
        .group_by(StockLayer.product_id)
        .subquery()
    )


def lowest_quantity(db: Session, tenant_id: int) -> Decimal:
    value = db.scalar(select(BusinessSettings.lowest_quantity).where(BusinessSettings.tenant_id == tenant_id))
    return value if value is not None else Decimal("0")


def _with_stock(stmt: Select[Any]) -> tuple[Select[Any], Any]:
    stock = stock_subquery()
    stock_col = func.coalesce(stock.c.stock, 0)
    return stmt.add_columns(stock_col).outerjoin(stock, stock.c.product_id == Product.id), stock_col


def _load_options() -> list[Any]:
    return [selectinload(Product.category), selectinload(Product.unit), selectinload(Product.color), selectinload(Product.size)]


def _view(db: Session, product: Product) -> ProductView:
    stock = db.scalar(select(func.coalesce(func.sum(StockLayer.remaining_quantity), 0)).where(StockLayer.product_id == product.id))
    stock = Decimal(stock)
    return ProductView(product, stock, stock <= lowest_quantity(db, product.tenant_id))


# ---------- Validation ----------


def _get(db: Session, tenant_id: int, product_id: int) -> Product:
    return get_or_404(db, Product, product_id, tenant_id, "Product")


def _check_refs(db: Session, tenant_id: int, values: dict[str, Any]) -> None:
    """Whether the category and attributes exist and belong to your own tenant."""
    refs = {"category_id": (Category, "Category"), "unit_id": (Unit, "Unit"), "color_id": (Color, "Color"), "size_id": (Size, "Size")}
    for field, (model, label) in refs.items():
        ref_id = values.get(field)
        if ref_id is None:
            continue
        obj = db.get(model, ref_id)
        if obj is None or obj.tenant_id != tenant_id:
            raise AppError(422, "invalid_reference", f"{label} not found.", {"field": field})


# ---------- Code ----------


def _next_code(db: Session, tenant_id: int) -> str:
    return next_code(db, tenant_id, Product.code, CODE_PREFIX)


# ---------- List and view ----------


def list_products(
    db: Session,
    tenant_id: int,
    *,
    page: int,
    per_page: int,
    search: str | None,
    category_id: int | None,
    status: str | None,
    low_stock: bool | None,
) -> tuple[list[ProductView], dict[str, int]]:
    lowest = lowest_quantity(db, tenant_id)
    stmt, stock_col = _with_stock(select(Product).where(Product.tenant_id == tenant_id))
    if search:
        pattern = f"%{search.lower()}%"
        stmt = stmt.where(or_(func.lower(Product.name).like(pattern), func.lower(Product.code).like(pattern)))
    if category_id is not None:
        stmt = stmt.where(Product.category_id == category_id)
    if status:
        stmt = stmt.where(Product.status == status)
    if low_stock is True:
        stmt = stmt.where(stock_col <= lowest)
    elif low_stock is False:
        stmt = stmt.where(stock_col > lowest)

    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.execute(
        stmt.options(*_load_options()).order_by(Product.position, Product.id).limit(per_page).offset((page - 1) * per_page)
    ).all()
    items = [ProductView(product, Decimal(stock), Decimal(stock) <= lowest) for product, stock in rows]
    meta = {"page": page, "per_page": per_page, "total": total, "last_page": max(1, -(-total // per_page))}
    return items, meta


def get_product(db: Session, tenant_id: int, product_id: int) -> ProductView:
    return _view(db, _get(db, tenant_id, product_id))


# ---------- Create and update ----------


def create_product(db: Session, tenant_id: int, data: dict[str, Any]) -> ProductView:
    _check_refs(db, tenant_id, data)
    code = _next_code(db, tenant_id)
    last_position = db.scalar(select(func.max(Product.position)).where(Product.tenant_id == tenant_id)) or 0
    product = Product(tenant_id=tenant_id, code=code, position=last_position + 1, **data)
    db.add(product)
    db.commit()
    db.refresh(product)
    return _view(db, product)


def update_product(db: Session, tenant_id: int, product_id: int, changes: dict[str, Any]) -> ProductView:
    product = _get(db, tenant_id, product_id)
    if "category_id" in changes and changes["category_id"] is None:
        raise AppError(422, "category_required", "A product must have a category.", {"field": "category_id"})
    if "sales_price" in changes and changes["sales_price"] is None:
        raise AppError(422, "price_required", "Sales price can't be empty.", {"field": "sales_price"})
    _check_refs(db, tenant_id, changes)
    for field, value in changes.items():
        setattr(product, field, value)
    db.commit()
    db.refresh(product)
    return _view(db, product)


def set_status(db: Session, tenant_id: int, product_id: int, status: str) -> ProductView:
    return update_product(db, tenant_id, product_id, {"status": status})


def delete_product(db: Session, tenant_id: int, product_id: int) -> None:
    product = _get(db, tenant_id, product_id)
    has_stock = db.scalar(select(StockLayer.id).where(StockLayer.product_id == product.id).limit(1)) is not None
    has_sales = db.scalar(select(SalesInvoiceItem.id).where(SalesInvoiceItem.product_id == product.id).limit(1)) is not None
    if has_stock or has_sales:
        reason = "stock" if has_stock else "sales history"
        raise AppError(409, "product_in_use", f'"{product.name}" has {reason} and can\'t be deleted. Mark it inactive instead.')
    image_url = product.image_url
    db.delete(product)
    db.commit()
    delete_upload(image_url)


# ---------- Image ----------


def set_image(db: Session, tenant_id: int, product_id: int, upload: UploadFile) -> ProductView:
    product = _get(db, tenant_id, product_id)
    old_url = product.image_url
    new_url = save_image(upload, f"products/{tenant_id}")
    try:
        product.image_url = new_url
        db.commit()
    except Exception:
        db.rollback()
        delete_upload(new_url)
        raise
    delete_upload(old_url)
    db.refresh(product)
    return _view(db, product)


def remove_image(db: Session, tenant_id: int, product_id: int) -> ProductView:
    product = _get(db, tenant_id, product_id)
    old_url = product.image_url
    product.image_url = None
    db.commit()
    delete_upload(old_url)
    db.refresh(product)
    return _view(db, product)


# ---------- Order ----------


def reorder(db: Session, tenant_id: int, ids: list[int]) -> None:
    """The given products keep their existing position slots, just in a new order.

    Example: sending products with positions 4, 5, 6 in order [C, A, B] gives C=4, A=5, B=6.
    This allows sorting within one page or one category without changing other products' order.
    """
    if len(ids) != len(set(ids)):
        raise AppError(422, "invalid_order", "Each product id can appear only once.")
    products = {p.id: p for p in db.scalars(select(Product).where(Product.tenant_id == tenant_id, Product.id.in_(ids)))}
    if len(products) != len(ids):
        raise AppError(422, "invalid_order", "Some products were not found.")
    slots = sorted(p.position for p in products.values())
    for slot, product_id in zip(slots, ids, strict=True):
        products[product_id].position = slot
    db.commit()
