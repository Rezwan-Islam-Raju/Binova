"""মডিউল ১: অথেন্টিকেশন। শুধু রিকোয়েস্ট ও রেসপন্স; লজিক services/auth_service.py-তে।"""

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
    """নতুন বিজনেস ও তার Admin। সাথে বিজনেস সেটিংস, Walk-in Customer ও ডিফল্ট মেনু তৈরি হয়।"""
    user, token = auth_service.register(db, name=body.name, email=body.email, password=body.password)
    return _token_response(user, token)


@router.post("/login", response_model=TokenResponse, responses=_errors)
def login(body: LoginRequest, db: DbSession) -> TokenResponse:
    """Email ও Password; সফল হলে JWT (`Authorization: Bearer …`)। ভুল হলে 401, Inactive হলে 403।"""
    user, token = auth_service.login(db, email=body.email, password=body.password)
    return _token_response(user, token)


@router.post("/logout", response_model=MessageResponse, responses=_errors)
def logout(auth: CurrentAuth, db: DbSession) -> MessageResponse:
    """এই টোকেন ব্ল্যাকলিস্টে যায়; এরপর এটা দিয়ে কোনো API চলে না।"""
    auth_service.logout(db, user_id=auth.user.id, jti=auth.jti, expires_at=auth.expires_at)
    return MessageResponse(message="Signed out.")


@router.get("/me", response_model=MeResponse, responses=_errors)
def me(user: CurrentUser, db: DbSession) -> MeResponse:
    """লগইন করা ইউজার ও তার মেনু (ফ্রন্টএন্ডের সাইডবার)।"""
    return MeResponse(user=UserBrief.model_validate(user), menus=auth_service.get_user_menus(db, user.id))


@router.post("/forgot-password", response_model=MessageResponse, responses=_errors)
def forgot_password(body: ForgotPasswordRequest, db: DbSession, background: BackgroundTasks) -> MessageResponse:
    """Email-এ ৪ ডিজিটের OTP (background-এ)। Email না থাকলেও একই উত্তর।"""
    dispatch = auth_service.request_password_reset(db, email=body.email)
    if dispatch is not None:
        background.add_task(send_otp_email, dispatch.email, dispatch.otp)
    # ইমেইল থাকুক বা না থাকুক, একই উত্তর
    return MessageResponse(message="If an account exists for this email, we sent a 4-digit code.")


@router.post("/verify-otp", response_model=VerifyOtpResponse, responses=_errors)
def verify_otp(body: VerifyOtpRequest, db: DbSession) -> VerifyOtpResponse:
    """OTP যাচাই; সফল হলে ১০ মিনিটের reset টোকেন। ৫ বার ভুল হলে 429।"""
    token = auth_service.verify_reset_otp(db, email=body.email, otp=body.otp)
    return VerifyOtpResponse(reset_token=token.token, expires_in=token.expires_in)


@router.post("/reset-password", response_model=MessageResponse, responses=_errors)
def reset_password(body: ResetPasswordRequest, db: DbSession) -> MessageResponse:
    """reset টোকেন + নতুন পাসওয়ার্ড। টোকেন একবারই চলে।"""
    auth_service.reset_password(db, reset_token=body.reset_token, new_password=body.new_password)
    return MessageResponse(message="Password changed. Sign in with your new password.")
