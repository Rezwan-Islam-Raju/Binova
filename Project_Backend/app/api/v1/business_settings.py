"""মডিউল ৪: বিজনেস সেটিংস। দেখতে যেকোনো ইউজার, বদলাতে শুধু Admin।"""

from fastapi import APIRouter, UploadFile

from app.api.async_session import AsyncSessionRoute
from app.api.deps import AdminUser, CurrentUser, DbSession
from app.schemas.business_settings import BusinessSettingsResponse, BusinessSettingsUpdate
from app.schemas.common import ErrorResponse
from app.services import business_settings_service as service

router = APIRouter(route_class=AsyncSessionRoute)

_errors = {code: {"model": ErrorResponse} for code in (401, 403, 404, 413, 415, 422)}


@router.get("", response_model=BusinessSettingsResponse, responses=_errors)
def get_settings(user: CurrentUser, db: DbSession) -> BusinessSettingsResponse:
    """VAT %, Lowest Quantity, Currency, Invoice Type: ইনভয়েস ও স্টকে সবাই এগুলো ব্যবহার করে।"""
    return BusinessSettingsResponse.model_validate(service.get_settings(db, user.tenant_id))


@router.put("", response_model=BusinessSettingsResponse, responses=_errors)
def update_settings(body: BusinessSettingsUpdate, admin: AdminUser, db: DbSession) -> BusinessSettingsResponse:
    """পুরো সেটিংস একবারে (শুধু Admin)। VAT ০–১০০, Currency ৩ অক্ষর।"""
    return BusinessSettingsResponse.model_validate(service.update_settings(db, admin.tenant_id, body))


@router.post("/logo", response_model=BusinessSettingsResponse, responses=_errors)
def upload_logo(file: UploadFile, admin: AdminUser, db: DbSession) -> BusinessSettingsResponse:
    """PNG, JPG বা WEBP; পুরনো লোগো মুছে যায়।"""
    return BusinessSettingsResponse.model_validate(service.set_logo(db, admin.tenant_id, file))


@router.delete("/logo", response_model=BusinessSettingsResponse, responses=_errors)
def delete_logo(admin: AdminUser, db: DbSession) -> BusinessSettingsResponse:
    """লোগো মুছে ফেলা (শুধু Admin)।"""
    return BusinessSettingsResponse.model_validate(service.remove_logo(db, admin.tenant_id))
