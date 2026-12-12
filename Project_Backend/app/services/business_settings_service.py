"""Business logic for business settings (Module 4)."""

from fastapi import UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.models import BusinessSettings
from app.schemas.business_settings import BusinessSettingsUpdate
from app.utils.file_upload import delete_upload, save_image


def get_settings(db: Session, tenant_id: int) -> BusinessSettings:
    """Created at registration, so it should always exist."""
    settings = db.scalar(select(BusinessSettings).where(BusinessSettings.tenant_id == tenant_id))
    if settings is None:
        raise AppError(404, "not_found", "Business settings not found.")
    return settings


def update_settings(db: Session, tenant_id: int, data: BusinessSettingsUpdate) -> BusinessSettings:
    settings = get_settings(db, tenant_id)
    for field, value in data.model_dump().items():
        setattr(settings, field, value)
    db.commit()
    db.refresh(settings)
    return settings


def set_logo(db: Session, tenant_id: int, upload: UploadFile) -> BusinessSettings:
    settings = get_settings(db, tenant_id)
    old_url = settings.logo_url
    new_url = save_image(upload, f"logos/{tenant_id}")
    try:
        settings.logo_url = new_url
        db.commit()
    except Exception:
        db.rollback()
        delete_upload(new_url)
        raise
    delete_upload(old_url)
    db.refresh(settings)
    return settings


def remove_logo(db: Session, tenant_id: int) -> BusinessSettings:
    settings = get_settings(db, tenant_id)
    old_url = settings.logo_url
    settings.logo_url = None
    db.commit()
    delete_upload(old_url)
    db.refresh(settings)
    return settings
