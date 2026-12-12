"""Business logic for product attributes (Module 5).

All four tables (colors, units, sizes, weights) have the same structure, so they share one generic service.
Rules: names are case-insensitive unique within a tenant; can't be deleted while used by a product.
"""

from typing import Any

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.models import ATTRIBUTE_MODELS, Product
from app.services.common import get_or_404

# Which product column uses each attribute (weights aren't used by products yet)
_PRODUCT_COLUMN = {"colors": Product.color_id, "units": Product.unit_id, "sizes": Product.size_id}

_LABEL = {"colors": "Color", "units": "Unit", "sizes": "Size", "weights": "Weight"}


def _model(attr_type: str) -> Any:
    return ATTRIBUTE_MODELS[attr_type]


def _ensure_name_free(db: Session, attr_type: str, tenant_id: int, name: str, exclude_id: int | None = None) -> None:
    model = _model(attr_type)
    stmt = select(model.id).where(model.tenant_id == tenant_id, func.lower(model.name) == name.lower())
    if exclude_id is not None:
        stmt = stmt.where(model.id != exclude_id)
    if db.scalar(stmt) is not None:
        raise AppError(409, "name_taken", f'{_LABEL[attr_type]} "{name}" already exists.')


def _commit_unique(db: Session, attr_type: str, name: str) -> None:
    """If two people use the same name at the same moment, the database's unique index also blocks it."""
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise AppError(409, "name_taken", f'{_LABEL[attr_type]} "{name}" already exists.') from exc


def list_attributes(db: Session, attr_type: str, tenant_id: int, search: str | None) -> list[Any]:
    model = _model(attr_type)
    stmt = select(model).where(model.tenant_id == tenant_id)
    if search:
        stmt = stmt.where(func.lower(model.name).like(f"%{search.lower()}%"))
    return list(db.scalars(stmt.order_by(func.lower(model.name), model.id)))


def create_attribute(db: Session, attr_type: str, tenant_id: int, name: str) -> Any:
    _ensure_name_free(db, attr_type, tenant_id, name)
    item = _model(attr_type)(tenant_id=tenant_id, name=name)
    db.add(item)
    _commit_unique(db, attr_type, name)
    db.refresh(item)
    return item


def update_attribute(db: Session, attr_type: str, tenant_id: int, item_id: int, name: str) -> Any:
    item = get_or_404(db, _model(attr_type), item_id, tenant_id, _LABEL[attr_type])
    _ensure_name_free(db, attr_type, tenant_id, name, exclude_id=item.id)
    item.name = name
    _commit_unique(db, attr_type, name)
    db.refresh(item)
    return item


def delete_attribute(db: Session, attr_type: str, tenant_id: int, item_id: int) -> None:
    item = get_or_404(db, _model(attr_type), item_id, tenant_id, _LABEL[attr_type])
    column = _PRODUCT_COLUMN.get(attr_type)
    if column is not None and db.scalar(select(Product.id).where(column == item.id).limit(1)) is not None:
        raise AppError(409, "attribute_in_use", f'{_LABEL[attr_type]} "{item.name}" is used by products and can\'t be deleted.')
    db.delete(item)
    db.commit()
