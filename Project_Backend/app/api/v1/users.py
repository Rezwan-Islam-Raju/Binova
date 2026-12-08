"""মডিউল ২: ইউজার ও রোল। শুধু রিকোয়েস্ট ও রেসপন্স; লজিক services/user_service.py-তে।"""

from typing import Annotated

from fastapi import APIRouter, Query, status

from app.api.async_session import AsyncSessionRoute
from app.api.deps import AdminUser, CurrentUser, DbSession, Paging
from app.schemas.common import ErrorResponse, MessageResponse, Page, PageMeta
from app.schemas.user import (
    ChangePasswordRequest,
    ProfileUpdate,
    Role,
    RoleInfo,
    Status,
    UserCreate,
    UserResponse,
    UserStatusUpdate,
    UserUpdate,
)
from app.services import user_service

router = APIRouter(route_class=AsyncSessionRoute)
roles_router = APIRouter(route_class=AsyncSessionRoute)

_errors = {code: {"model": ErrorResponse} for code in (400, 401, 403, 404, 409, 422)}


# ---------- মাই প্রোফাইল (যেকোনো লগইন করা ইউজার) ----------
# /users/me আগে, /users/{user_id} পরে: না হলে "me"-কে id ভাবা হবে


@router.get("/me", response_model=UserResponse, responses=_errors)
def my_profile(user: CurrentUser) -> UserResponse:
    """লগইন করা ইউজারের প্রোফাইল।"""
    return UserResponse.model_validate(user)


@router.patch("/me", response_model=UserResponse, responses=_errors)
def update_my_profile(body: ProfileUpdate, user: CurrentUser, db: DbSession) -> UserResponse:
    """নাম বদলানো যায়; Email বদলানো যায় না।"""
    return UserResponse.model_validate(user_service.update_profile(db, user, name=body.name))


@router.post("/me/change-password", response_model=MessageResponse, responses=_errors)
def change_my_password(body: ChangePasswordRequest, user: CurrentUser, db: DbSession) -> MessageResponse:
    """বর্তমান পাসওয়ার্ড দিয়ে নতুন পাসওয়ার্ড সেট।"""
    user_service.change_password(db, user, current_password=body.current_password, new_password=body.new_password)
    return MessageResponse(message="Password changed.")


# ---------- ইউজার ম্যানেজমেন্ট (শুধু নিজের টেন্যান্টের Admin) ----------


@router.get("", response_model=Page[UserResponse], responses=_errors)
def list_users(
    admin: AdminUser,
    db: DbSession,
    paging: Paging,
    role: Annotated[Role | None, Query()] = None,
    user_status: Annotated[Status | None, Query(alias="status")] = None,
) -> Page[UserResponse]:
    """নিজের টেন্যান্টের ইউজার (শুধু Admin); ফিল্টার: role, status, search।"""
    items, meta = user_service.list_users(
        db, admin.tenant_id, page=paging.page, per_page=paging.per_page, search=paging.search, role=role, status=user_status
    )
    return Page[UserResponse](items=[UserResponse.model_validate(u) for u in items], meta=PageMeta(**meta))


@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED, responses=_errors)
def create_user(body: UserCreate, admin: AdminUser, db: DbSession) -> UserResponse:
    """নতুন ইউজার; রোলের ডিফল্ট মেনু নিজে থেকে যোগ হয়।"""
    user = user_service.create_user(db, admin.tenant_id, name=body.name, email=body.email, password=body.password, role=body.role)
    return UserResponse.model_validate(user)


@router.get("/{user_id}", response_model=UserResponse, responses=_errors)
def get_user(user_id: int, admin: AdminUser, db: DbSession) -> UserResponse:
    """একজন ইউজার (শুধু Admin, নিজের টেন্যান্ট)।"""
    return UserResponse.model_validate(user_service.get_user(db, admin.tenant_id, user_id))


@router.patch("/{user_id}", response_model=UserResponse, responses=_errors)
def update_user(user_id: int, body: UserUpdate, admin: AdminUser, db: DbSession) -> UserResponse:
    """নাম ও রোল। রোল বদলালে মেনু নতুন রোলের ডিফল্টে ফেরে।"""
    return UserResponse.model_validate(user_service.update_user(db, admin, user_id, name=body.name, role=body.role))


@router.patch("/{user_id}/status", response_model=UserResponse, responses=_errors)
def set_user_status(user_id: int, body: UserStatusUpdate, admin: AdminUser, db: DbSession) -> UserResponse:
    """Inactive হলে ইউজার আর লগইন করতে পারে না, পুরনো টোকেনও চলে না।"""
    return UserResponse.model_validate(user_service.set_status(db, admin, user_id, status=body.status))


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT, responses=_errors)
def delete_user(user_id: int, admin: AdminUser, db: DbSession) -> None:
    """ইউজার ডিলিট (শুধু Admin)। নিজেকে নয় (409); রেকর্ড থাকলে 409, তখন Inactive করুন।"""
    user_service.delete_user(db, admin, user_id)


# ---------- রোল ----------


@roles_router.get("", response_model=list[RoleInfo], responses=_errors)
def list_roles(_: CurrentUser) -> list[RoleInfo]:
    """তিনটা রোল ও তাদের বিবরণ।"""
    return [RoleInfo(key=key, label=label, description=desc) for key, label, desc in user_service.ROLES]
