"""সিকিউরিটি ফাংশন: পাসওয়ার্ড hash, JWT, OTP।

এখানে ডেটাবেসের কোনো কাজ নেই; শুধু বিশুদ্ধ (pure) ফাংশন।
"""

import hashlib
import hmac
import secrets
import uuid
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Any, Literal

from jose import JWTError, jwt
from passlib.context import CryptContext

from app.core.config import settings

_pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

TokenType = Literal["access", "reset"]
RESET_TOKEN_MINUTES = 10
OTP_LENGTH = 4


class TokenError(Exception):
    """টোকেন ভুল, মেয়াদোত্তীর্ণ বা ভুল ধরনের।"""


@dataclass(frozen=True)
class IssuedToken:
    token: str
    jti: str
    expires_at: datetime
    expires_in: int  # সেকেন্ড


# ---------- পাসওয়ার্ড ----------


def hash_password(password: str) -> str:
    return _pwd_context.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return _pwd_context.verify(password, password_hash)
    except ValueError:
        return False


# ---------- JWT ----------


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _issue(claims: dict[str, Any], token_type: TokenType, minutes: int) -> IssuedToken:
    issued_at = _now()
    expires_at = issued_at + timedelta(minutes=minutes)
    jti = uuid.uuid4().hex
    payload = {**claims, "type": token_type, "jti": jti, "iat": issued_at, "exp": expires_at}
    token = jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
    return IssuedToken(token=token, jti=jti, expires_at=expires_at, expires_in=minutes * 60)


def create_access_token(user_id: int, tenant_id: int, role: str) -> IssuedToken:
    """লগইনের JWT: কে, কোন টেন্যান্ট, কোন রোল।"""
    return _issue({"sub": str(user_id), "tid": tenant_id, "role": role}, "access", settings.ACCESS_TOKEN_EXPIRE_MINUTES)


def create_reset_token(user_id: int, otp_id: int) -> IssuedToken:
    """OTP যাচাইয়ের পর পাসওয়ার্ড বদলানোর স্বল্পমেয়াদি টোকেন।"""
    return _issue({"sub": str(user_id), "otp": otp_id}, "reset", RESET_TOKEN_MINUTES)


def decode_token(token: str, expected_type: TokenType) -> dict[str, Any]:
    """টোকেন পড়া; ভুল সই, মেয়াদ শেষ বা ভুল ধরন হলে TokenError।"""
    try:
        payload = jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
    except JWTError as exc:
        raise TokenError(str(exc)) from exc
    if payload.get("type") != expected_type or "sub" not in payload or "jti" not in payload:
        raise TokenError("wrong token type")
    return payload


# ---------- OTP ----------


def generate_otp() -> str:
    """৪ ডিজিটের OTP, যেমন "0427"।"""
    return f"{secrets.randbelow(10**OTP_LENGTH):0{OTP_LENGTH}d}"


def hash_otp(otp: str) -> str:
    """OTP সরাসরি সেভ হয় না; secret দিয়ে HMAC-SHA256।"""
    return hmac.new(settings.JWT_SECRET_KEY.encode(), otp.encode(), hashlib.sha256).hexdigest()


def verify_otp(otp: str, otp_hash: str) -> bool:
    return hmac.compare_digest(hash_otp(otp), otp_hash)
