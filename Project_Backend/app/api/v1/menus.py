"""Module 3: menu permissions (admin only). Logic lives in services/menu_service.py."""

from fastapi import APIRouter

from app.api.async_session import AsyncSessionRoute
from app.api.deps import AdminUser, DbSession
from app.schemas.auth import MenuItem
from app.schemas.common import ErrorResponse
from app.schemas.menu import MenuNode, RoleDefaultMenusResponse, UserMenusResponse, UserMenusUpdate
from app.schemas.user import Role
from app.services import menu_service, user_service

router = APIRouter(route_class=AsyncSessionRoute)

_errors = {code: {"model": ErrorResponse} for code in (401, 403, 404, 422)}


@router.get("/menus", response_model=list[MenuNode], responses=_errors)
def list_menus(_: AdminUser, db: DbSession) -> list[MenuNode]:
    """All system menus, as a tree."""
    return [MenuNode.model_validate(node) for node in menu_service.menu_tree(db)]


@router.get("/users/{user_id}/menus", response_model=UserMenusResponse, responses=_errors)
def get_user_menus(user_id: int, admin: AdminUser, db: DbSession) -> UserMenusResponse:
    """A user's menu access (admin only)."""
    user = user_service.get_user(db, admin.tenant_id, user_id)
    menus = menu_service.list_user_menus(db, user)
    return UserMenusResponse(user_id=user.id, menus=[MenuItem.model_validate(m) for m in menus])


@router.put("/users/{user_id}/menus", response_model=UserMenusResponse, responses=_errors)
def replace_user_menus(user_id: int, body: UserMenusUpdate, admin: AdminUser, db: DbSession) -> UserMenusResponse:
    """Replace a user's menu list entirely. Parents are added automatically with submenus."""
    user = user_service.get_user(db, admin.tenant_id, user_id)
    menus = menu_service.replace_user_menus(db, user, body.menu_ids)
    return UserMenusResponse(user_id=user.id, menus=[MenuItem.model_validate(m) for m in menus])


@router.get("/role-default-menus/{role}", response_model=RoleDefaultMenusResponse, responses=_errors)
def get_role_default_menus(role: Role, _: AdminUser, db: DbSession) -> RoleDefaultMenusResponse:
    """A role's default menus; these are copied when a new user is created."""
    menus = menu_service.role_default_menus(db, role)
    return RoleDefaultMenusResponse(role=role, menus=[MenuItem.model_validate(m) for m in menus])
