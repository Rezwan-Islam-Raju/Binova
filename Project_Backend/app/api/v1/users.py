"""Module 2: users and roles. Requests and responses only; logic lives in services/user_service.py."""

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


# ---------- My profile (any logged-in user) ----------
# /users/me must come before /users/{user_id}, or "me" would be treated as an id


@router.get("/me", response_model=UserResponse, responses=_errors)
def my_profile(user: CurrentUser) -> UserResponse:
    """Profile of the logged-in user."""
    return UserResponse.model_validate(user)


@router.patch("/me", response_model=UserResponse, responses=_errors)
def update_my_profile(body: ProfileUpdate, user: CurrentUser, db: DbSession) -> UserResponse:
    """Name can be changed; email cannot."""
    return UserResponse.model_validate(user_service.update_profile(db, user, name=body.name))


@router.post("/me/change-password", response_model=MessageResponse, responses=_errors)
def change_my_password(body: ChangePasswordRequest, user: CurrentUser, db: DbSession) -> MessageResponse:
    """Set a new password with the current password."""
    user_service.change_password(db, user, current_password=body.current_password, new_password=body.new_password)
    return MessageResponse(message="Password changed.")


# ---------- User management (admin of the same tenant only) ----------


@router.get("", response_model=Page[UserResponse], responses=_errors)
def list_users(
    admin: AdminUser,
    db: DbSession,
    paging: Paging,
    role: Annotated[Role | None, Query()] = None,
    user_status: Annotated[Status | None, Query(alias="status")] = None,
) -> Page[UserResponse]:
    """Users of own tenant (admin only); filters: role, status, search."""
    items, meta = user_service.list_users(
        db, admin.tenant_id, page=paging.page, per_page=paging.per_page, search=paging.search, role=role, status=user_status
    )
    return Page[UserResponse](items=[UserResponse.model_validate(u) for u in items], meta=PageMeta(**meta))


@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED, responses=_errors)
def create_user(body: UserCreate, admin: AdminUser, db: DbSession) -> UserResponse:
    """Create a user; the role's default menus are added automatically."""
    user = user_service.create_user(db, admin.tenant_id, name=body.name, email=body.email, password=body.password, role=body.role)
    return UserResponse.model_validate(user)


@router.get("/{user_id}", response_model=UserResponse, responses=_errors)
def get_user(user_id: int, admin: AdminUser, db: DbSession) -> UserResponse:
    """A single user (admin only, own tenant)."""
    return UserResponse.model_validate(user_service.get_user(db, admin.tenant_id, user_id))


@router.patch("/{user_id}", response_model=UserResponse, responses=_errors)
def update_user(user_id: int, body: UserUpdate, admin: AdminUser, db: DbSession) -> UserResponse:
    """Name and role. Changing the role resets menus to the new role's defaults."""
    return UserResponse.model_validate(user_service.update_user(db, admin, user_id, name=body.name, role=body.role))


@router.patch("/{user_id}/status", response_model=UserResponse, responses=_errors)
def set_user_status(user_id: int, body: UserStatusUpdate, admin: AdminUser, db: DbSession) -> UserResponse:
    """Inactive users can no longer log in, and their old tokens stop working."""
    return UserResponse.model_validate(user_service.set_status(db, admin, user_id, status=body.status))


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT, responses=_errors)
def delete_user(user_id: int, admin: AdminUser, db: DbSession) -> None:
    """Delete user (admin only). Not yourself (409); 409 if records exist, then set Inactive instead."""
    user_service.delete_user(db, admin, user_id)


# ---------- Roles ----------


@roles_router.get("", response_model=list[RoleInfo], responses=_errors)
def list_roles(_: CurrentUser) -> list[RoleInfo]:
    """The three roles and their descriptions."""
    return [RoleInfo(key=key, label=label, description=desc) for key, label, desc in user_service.ROLES]
