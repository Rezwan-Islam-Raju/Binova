"""Dependencies reused across routes.

Sprint 1: get_db
Sprint 3: get_auth_context, get_current_user, require_admin
Sprint 4: require_menu
"""

from collections.abc import AsyncIterator, Callable
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Annotated

from fastapi import Depends, Query
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.core.errors import AppError
from app.core.security import TokenError, decode_token
from app.models import Tenant, User
from app.services import auth_service, menu_service


async def get_db() -> AsyncIterator[AsyncSession]:
    """Opens a database session per request and closes it when done."""
    async with SessionLocal() as db:
        yield db


DbSession = Annotated[AsyncSession, Depends(get_db)]

_bearer = HTTPBearer(auto_error=False, description="Login JWT")


@dataclass(frozen=True)
class AuthContext:
    user: User
    jti: str
    expires_at: datetime


def _unauthorized(code: str, message: str) -> AppError:
    return AppError(401, code, message)


async def get_auth_context(
    db: DbSession,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
) -> AuthContext:
    """Verify JWT -> blacklist check -> user and tenant must be active."""
    return await db.run_sync(lambda sync_db: _get_auth_context(sync_db, credentials))


def _get_auth_context(
    db: Session,
    credentials: HTTPAuthorizationCredentials | None,
) -> AuthContext:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise _unauthorized("not_authenticated", "Sign in to continue.")
    try:
        payload = decode_token(credentials.credentials, "access")
    except TokenError as exc:
        raise _unauthorized("invalid_token", "Your session is invalid or has expired. Sign in again.") from exc

    if auth_service.is_token_revoked(db, payload["jti"]):
        raise _unauthorized("token_revoked", "You have signed out. Sign in again.")

    user = db.get(User, int(payload["sub"]))
    if user is None or user.tenant_id != payload.get("tid"):
        raise _unauthorized("invalid_token", "Your session is invalid or has expired. Sign in again.")
    if user.status != "active":
        raise AppError(403, "user_inactive", "This account is inactive. Ask your admin to activate it.")
    tenant = db.get(Tenant, user.tenant_id)
    if tenant is None or tenant.status != "active":
        raise AppError(403, "tenant_inactive", "This business account is inactive.")

    return AuthContext(user=user, jti=payload["jti"], expires_at=datetime.fromtimestamp(payload["exp"], tz=timezone.utc))


def get_current_user(ctx: Annotated[AuthContext, Depends(get_auth_context)]) -> User:
    return ctx.user


def require_admin(user: Annotated[User, Depends(get_current_user)]) -> User:
    if user.role != "admin":
        raise AppError(403, "admin_only", "Only an admin can do this.")
    return user


CurrentAuth = Annotated[AuthContext, Depends(get_auth_context)]
CurrentUser = Annotated[User, Depends(get_current_user)]
AdminUser = Annotated[User, Depends(require_admin)]


def require_menu(menu_name: str) -> Callable[..., User]:
    """Menu access check: 403 if this menu is not in the user's user_menus.

    Admin can always pass (no risk of locking themselves out by editing their own menus).
    Usage: `user: Annotated[User, Depends(require_menu("Products"))]`
    """

    async def dependency(db: DbSession, user: CurrentUser) -> User:
        has_menu = user.role == "admin" or await db.run_sync(
            lambda sync_db: menu_service.user_has_menu(sync_db, user.id, menu_name)
        )
        if has_menu:
            return user
        raise AppError(403, "menu_access_denied", f"You don't have access to {menu_name}.")

    dependency.__name__ = f"require_menu_{menu_name.lower().replace(' ', '_')}"
    return dependency


def require_any_menu(*menu_names: str) -> Callable[..., User]:
    """Any one of several menus is enough (e.g. product list: Products or Sales invoices)."""

    async def dependency(db: DbSession, user: CurrentUser) -> User:
        has_menu = user.role == "admin" or await db.run_sync(
            lambda sync_db: any(menu_service.user_has_menu(sync_db, user.id, name) for name in menu_names)
        )
        if has_menu:
            return user
        raise AppError(403, "menu_access_denied", f"You don't have access to {' or '.join(menu_names)}.")

    dependency.__name__ = "require_any_menu_" + "_".join(n.lower().replace(" ", "_") for n in menu_names)
    return dependency


# ---------- Common query params for list APIs ----------


@dataclass(frozen=True)
class PageParams:
    page: int
    per_page: int
    search: str | None


def get_page_params(
    page: Annotated[int, Query(ge=1)] = 1,
    per_page: Annotated[int, Query(ge=1, le=100)] = 20,
    search: Annotated[str | None, Query(max_length=100)] = None,
) -> PageParams:
    return PageParams(page=page, per_page=per_page, search=(search or "").strip() or None)


Paging = Annotated[PageParams, Depends(get_page_params)]
