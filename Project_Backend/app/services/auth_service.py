"""Business logic for authentication (Module 1)."""

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.errors import AppError
from app.core.security import (
    IssuedToken,
    TokenError,
    create_access_token,
    create_reset_token,
    decode_token,
    generate_otp,
    hash_otp,
    hash_password,
    verify_otp,
    verify_password,
)
from app.models import (
    BusinessSettings,
    Customer,
    Menu,
    PasswordResetOtp,
    RoleDefaultMenu,
    Tenant,
    TokenBlacklist,
    User,
    UserMenu,
)
from app.services import payment_service

WALK_IN_CUSTOMER_NAME = "Walk-in Customer"


def _now() -> datetime:
    return datetime.now(timezone.utc)


def find_user_by_email(db: Session, email: str) -> User | None:
    return db.scalar(select(User).where(func.lower(User.email) == email.strip().lower()))


def copy_role_default_menus(db: Session, user: User) -> None:
    """Copy the role's default menus as the user's menus (on registration and new user creation)."""
    menu_ids = db.scalars(select(RoleDefaultMenu.menu_id).where(RoleDefaultMenu.role == user.role)).all()
    db.add_all(UserMenu(tenant_id=user.tenant_id, user_id=user.id, menu_id=menu_id) for menu_id in menu_ids)


def get_user_menus(db: Session, user_id: int) -> list[Menu]:
    return list(
        db.scalars(
            select(Menu)
            .join(UserMenu, UserMenu.menu_id == Menu.id)
            .where(UserMenu.user_id == user_id)
            .order_by(Menu.parent_id.nulls_first(), Menu.position, Menu.id)
        )
    )


def _ensure_can_sign_in(db: Session, user: User) -> None:
    if user.status != "active":
        raise AppError(403, "user_inactive", "This account is inactive. Ask your admin to activate it.")
    tenant = db.get(Tenant, user.tenant_id)
    if tenant is None or tenant.status != "active":
        raise AppError(403, "tenant_inactive", "This business account is inactive.")


# ---------- Registration ----------


def register(db: Session, *, name: str, email: str, password: str) -> tuple[User, IssuedToken]:
    """New business in one transaction: tenant -> Admin -> business settings -> Walk-in Customer
    -> default payment methods (Cash, bKash, Card) -> Admin's default menus."""
    if find_user_by_email(db, email):
        raise AppError(409, "email_taken", "An account with this email already exists.")

    tenant = Tenant()
    db.add(tenant)
    db.flush()

    user = User(tenant_id=tenant.id, name=name, email=email.strip(), password_hash=hash_password(password), role="admin")
    db.add(user)
    # The business name can be changed later from business settings
    db.add(BusinessSettings(tenant_id=tenant.id, business_name=name))
    db.add(Customer(tenant_id=tenant.id, name=WALK_IN_CUSTOMER_NAME, is_walk_in=True))
    payment_service.create_default_methods(db, tenant.id)
    db.flush()

    copy_role_default_menus(db, user)
    user.last_login_at = _now()
    db.commit()
    db.refresh(user)
    return user, create_access_token(user.id, user.tenant_id, user.role)


# ---------- Login / Logout ----------


def login(db: Session, *, email: str, password: str) -> tuple[User, IssuedToken]:
    user = find_user_by_email(db, email)
    if user is None or not verify_password(password, user.password_hash):
        raise AppError(401, "invalid_credentials", "Email or password is incorrect.")
    _ensure_can_sign_in(db, user)

    user.last_login_at = _now()
    db.commit()
    return user, create_access_token(user.id, user.tenant_id, user.role)


def logout(db: Session, *, user_id: int, jti: str, expires_at: datetime) -> None:
    """Add the token to the blacklist; the record can be deleted after it expires."""
    if db.scalar(select(TokenBlacklist.id).where(TokenBlacklist.jti == jti)) is None:
        db.add(TokenBlacklist(jti=jti, user_id=user_id, expires_at=expires_at))
        db.commit()


def is_token_revoked(db: Session, jti: str) -> bool:
    return db.scalar(select(TokenBlacklist.id).where(TokenBlacklist.jti == jti)) is not None


# ---------- Password reset (OTP) ----------


@dataclass(frozen=True)
class OtpDispatch:
    """The API will send the email in the background."""

    email: str
    otp: str


def request_password_reset(db: Session, *, email: str) -> OtpDispatch | None:
    """Generate a 4-digit OTP. The same response is returned whether or not the email exists (so existence can't be detected)."""
    user = find_user_by_email(db, email)
    if user is None or user.status != "active":
        return None

    now = _now()
    # Invalidate previous unused OTPs: only the latest one is ever valid
    for old in db.scalars(select(PasswordResetOtp).where(PasswordResetOtp.user_id == user.id, PasswordResetOtp.used_at.is_(None))):
        old.used_at = now

    otp = generate_otp()
    db.add(PasswordResetOtp(user_id=user.id, otp_hash=hash_otp(otp), expires_at=now + timedelta(minutes=settings.OTP_EXPIRE_MINUTES)))
    db.commit()
    return OtpDispatch(email=user.email, otp=otp)


def _invalid_code() -> AppError:
    return AppError(400, "otp_invalid", "The code is incorrect or has expired. Request a new code.")


def _expired_code() -> AppError:
    return AppError(400, "otp_expired", "The code has expired. Request a new code.")


def _too_many_attempts() -> AppError:
    return AppError(429, "otp_too_many_attempts", "Too many wrong codes. Request a new code.")


def verify_reset_otp(db: Session, *, email: str, otp: str) -> IssuedToken:
    user = find_user_by_email(db, email)
    if user is None:
        raise _invalid_code()

    record = db.scalar(
        select(PasswordResetOtp)
        .where(PasswordResetOtp.user_id == user.id, PasswordResetOtp.used_at.is_(None))
        .order_by(PasswordResetOtp.created_at.desc(), PasswordResetOtp.id.desc())
        .limit(1)
    )
    if record is None:
        raise _invalid_code()
    if record.expires_at <= _now():
        raise _expired_code()
    if record.attempts >= settings.OTP_MAX_ATTEMPTS:
        raise _too_many_attempts()

    if not verify_otp(otp, record.otp_hash):
        record.attempts += 1
        db.commit()
        if record.attempts >= settings.OTP_MAX_ATTEMPTS:
            raise _too_many_attempts()
        raise _invalid_code()

    record.verified_at = _now()
    db.commit()
    return create_reset_token(user.id, record.id)


def reset_password(db: Session, *, reset_token: str, new_password: str) -> None:
    invalid = AppError(400, "reset_token_invalid", "This reset link is invalid or has expired. Start again.")
    try:
        payload = decode_token(reset_token, "reset")
    except TokenError as exc:
        raise invalid from exc

    record = db.get(PasswordResetOtp, int(payload.get("otp", 0)))
    if (
        record is None
        or record.user_id != int(payload["sub"])
        or record.verified_at is None
        or record.used_at is not None
    ):
        raise invalid

    user = db.get(User, record.user_id)
    if user is None:
        raise invalid
    user.password_hash = hash_password(new_password)
    record.used_at = _now()
    db.commit()
