"""Module 1: authentication. Requests and responses only; logic lives in services/auth_service.py."""

from fastapi import APIRouter, BackgroundTasks, status

from app.api.async_session import AsyncSessionRoute
from app.api.deps import CurrentAuth, CurrentUser, DbSession
from app.core.security import IssuedToken
from app.models import User
from app.schemas.auth import (
    ForgotPasswordRequest,
    LoginRequest,
    MeResponse,
    RegisterRequest,
    ResetPasswordRequest,
    TokenResponse,
    UserBrief,
    VerifyOtpRequest,
    VerifyOtpResponse,
)
from app.schemas.common import ErrorResponse, MessageResponse
from app.services import auth_service
from app.utils.email import send_otp_email

router = APIRouter(route_class=AsyncSessionRoute)

_errors = {code: {"model": ErrorResponse} for code in (400, 401, 403, 409, 422, 429)}


def _token_response(user: User, token: IssuedToken) -> TokenResponse:
    return TokenResponse(access_token=token.token, expires_in=token.expires_in, user=UserBrief.model_validate(user))


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED, responses=_errors)
def register(body: RegisterRequest, db: DbSession) -> TokenResponse:
    """New business and its admin. Business settings, Walk-in Customer and default menus are created too."""
    user, token = auth_service.register(db, name=body.name, email=body.email, password=body.password)
    return _token_response(user, token)


@router.post("/login", response_model=TokenResponse, responses=_errors)
def login(body: LoginRequest, db: DbSession) -> TokenResponse:
    """Email and password; on success a JWT (`Authorization: Bearer ...`). 401 on wrong credentials, 403 if Inactive."""
    user, token = auth_service.login(db, email=body.email, password=body.password)
    return _token_response(user, token)


@router.post("/logout", response_model=MessageResponse, responses=_errors)
def logout(auth: CurrentAuth, db: DbSession) -> MessageResponse:
    """This token is blacklisted; no API works with it afterwards."""
    auth_service.logout(db, user_id=auth.user.id, jti=auth.jti, expires_at=auth.expires_at)
    return MessageResponse(message="Signed out.")


@router.get("/me", response_model=MeResponse, responses=_errors)
def me(user: CurrentUser, db: DbSession) -> MeResponse:
    """Logged-in user and their menus (frontend sidebar)."""
    return MeResponse(user=UserBrief.model_validate(user), menus=auth_service.get_user_menus(db, user.id))


@router.post("/forgot-password", response_model=MessageResponse, responses=_errors)
def forgot_password(body: ForgotPasswordRequest, db: DbSession, background: BackgroundTasks) -> MessageResponse:
    """A 4-digit OTP is emailed (in the background). Same response even if the email doesn't exist."""
    dispatch = auth_service.request_password_reset(db, email=body.email)
    if dispatch is not None:
        background.add_task(send_otp_email, dispatch.email, dispatch.otp)
    # Same response whether or not the email exists
    return MessageResponse(message="If an account exists for this email, we sent a 4-digit code.")


@router.post("/verify-otp", response_model=VerifyOtpResponse, responses=_errors)
def verify_otp(body: VerifyOtpRequest, db: DbSession) -> VerifyOtpResponse:
    """Verifies the OTP; on success returns a 10-minute reset token. 429 after 5 wrong attempts."""
    token = auth_service.verify_reset_otp(db, email=body.email, otp=body.otp)
    return VerifyOtpResponse(reset_token=token.token, expires_in=token.expires_in)


@router.post("/reset-password", response_model=MessageResponse, responses=_errors)
def reset_password(body: ResetPasswordRequest, db: DbSession) -> MessageResponse:
    """Reset token + new password. The token works only once."""
    auth_service.reset_password(db, reset_token=body.reset_token, new_password=body.new_password)
    return MessageResponse(message="Password changed. Sign in with your new password.")
