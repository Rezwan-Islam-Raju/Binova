"""রাউটে বারবার ব্যবহৃত ডিপেন্ডেন্সি।

স্প্রিন্ট 1: get_db
স্প্রিন্ট 3: get_auth_context, get_current_user, require_admin
স্প্রিন্ট 4: require_menu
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
    """প্রতিটা রিকোয়েস্টে একটা ডেটাবেস session, কাজ শেষে বন্ধ।"""
    async with SessionLocal() as db:
        yield db


DbSession = Annotated[AsyncSession, Depends(get_db)]

_bearer = HTTPBearer(auto_error=False, description="লগইনের JWT")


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
    """JWT যাচাই → ব্ল্যাকলিস্ট চেক → ইউজার ও টেন্যান্ট Active কি না।"""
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
    """মেনু অ্যাক্সেস চেক: ইউজারের user_menus-এ এই মেনু না থাকলে 403।

    Admin সবসময় পারে (নিজের মেনু বদলে নিজেকে আটকে ফেলার ঝুঁকি নেই)।
    ব্যবহার: `user: Annotated[User, Depends(require_menu("Products"))]`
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
    """কয়েকটা মেনুর যেকোনো একটা থাকলেই চলবে (যেমন প্রোডাক্টের তালিকা: Products বা Sales invoices)।"""

    async def dependency(db: DbSession, user: CurrentUser) -> User:
        has_menu = user.role == "admin" or await db.run_sync(
            lambda sync_db: any(menu_service.user_has_menu(sync_db, user.id, name) for name in menu_names)
        )
        if has_menu:
            return user
        raise AppError(403, "menu_access_denied", f"You don't have access to {' or '.join(menu_names)}.")

    dependency.__name__ = "require_any_menu_" + "_".join(n.lower().replace(" ", "_") for n in menu_names)
    return dependency


# ---------- লিস্ট API-র কমন কোয়েরি প্যারামিটার ----------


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
