"""Business logic for product categories (Module 6).

Rules: names are case-insensitive unique; image is optional; Drag & Drop order (position);
can't be deleted if it has products.
"""

from fastapi import UploadFile
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.models import Category, Product
from app.services.common import get_or_404
from app.utils.file_upload import delete_upload, save_image


def _get(db: Session, tenant_id: int, category_id: int) -> Category:
    return get_or_404(db, Category, category_id, tenant_id, "Category")


def _ensure_name_free(db: Session, tenant_id: int, name: str, exclude_id: int | None = None) -> None:
    stmt = select(Category.id).where(Category.tenant_id == tenant_id, func.lower(Category.name) == name.lower())
    if exclude_id is not None:
        stmt = stmt.where(Category.id != exclude_id)
    if db.scalar(stmt) is not None:
        raise AppError(409, "name_taken", f'Category "{name}" already exists.')


def _commit_unique(db: Session, name: str) -> None:
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise AppError(409, "name_taken", f'Category "{name}" already exists.') from exc


def list_categories(db: Session, tenant_id: int, search: str | None) -> list[Category]:
    stmt = select(Category).where(Category.tenant_id == tenant_id)
    if search:
        stmt = stmt.where(func.lower(Category.name).like(f"%{search.lower()}%"))
    return list(db.scalars(stmt.order_by(Category.position, Category.id)))


def get_category(db: Session, tenant_id: int, category_id: int) -> Category:
    return _get(db, tenant_id, category_id)


def create_category(db: Session, tenant_id: int, name: str) -> Category:
    _ensure_name_free(db, tenant_id, name)
    # New category goes to the end of the list
    last = db.scalar(select(func.max(Category.position)).where(Category.tenant_id == tenant_id)) or 0
    category = Category(tenant_id=tenant_id, name=name, position=last + 1)
    db.add(category)
    _commit_unique(db, name)
    db.refresh(category)
    return category


def update_category(db: Session, tenant_id: int, category_id: int, name: str) -> Category:
    category = _get(db, tenant_id, category_id)
    _ensure_name_free(db, tenant_id, name, exclude_id=category.id)
    category.name = name
    _commit_unique(db, name)
    db.refresh(category)
    return category


def delete_category(db: Session, tenant_id: int, category_id: int) -> None:
    category = _get(db, tenant_id, category_id)
    if db.scalar(select(Product.id).where(Product.category_id == category.id).limit(1)) is not None:
        raise AppError(409, "category_has_products", f'Category "{category.name}" has products. Move or delete them first.')
    image_url = category.image_url
    db.delete(category)
    db.commit()
    delete_upload(image_url)


def set_image(db: Session, tenant_id: int, category_id: int, upload: UploadFile) -> Category:
    category = _get(db, tenant_id, category_id)
    old_url = category.image_url
    new_url = save_image(upload, f"categories/{tenant_id}")
    try:
        category.image_url = new_url
        db.commit()
    except Exception:
        db.rollback()
        delete_upload(new_url)
        raise
    delete_upload(old_url)
    db.refresh(category)
    return category


def remove_image(db: Session, tenant_id: int, category_id: int) -> Category:
    category = _get(db, tenant_id, category_id)
    old_url = category.image_url
    category.image_url = None
    db.commit()
    delete_upload(old_url)
    db.refresh(category)
    return category


def reorder(db: Session, tenant_id: int, ids: list[int]) -> list[Category]:
    """Save the whole order at once after Drag & Drop (in a single transaction).

    Every category id of the tenant must be sent exactly once.
    """
    categories = {c.id: c for c in db.scalars(select(Category).where(Category.tenant_id == tenant_id))}
    if len(ids) != len(set(ids)) or set(ids) != set(categories):
        raise AppError(422, "invalid_order", "Send every category id exactly once.")
    for position, category_id in enumerate(ids, start=1):
        categories[category_id].position = position
    db.commit()
    return list_categories(db, tenant_id, None)
