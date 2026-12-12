"""Authentication requests and responses."""

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
# bcrypt reads at most 72 bytes
Password = Annotated[str, Field(min_length=8, max_length=72)]
Email = Annotated[EmailStr, Field(max_length=150)]


# ---------- Requests ----------


class RegisterRequest(BaseModel):
    name: Name
    email: Email
    password: Password


class LoginRequest(BaseModel):
    email: Email
    password: Annotated[str, Field(min_length=1, max_length=72)]


class ForgotPasswordRequest(BaseModel):
    email: Email


class VerifyOtpRequest(BaseModel):
    email: Email
    otp: Annotated[str, Field(pattern=r"^\d{4}$", description="4-digit code")]


class ResetPasswordRequest(BaseModel):
    reset_token: str
    new_password: Password


# ---------- Responses ----------


class UserBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    tenant_id: int
    name: str
    email: str
    role: Literal["admin", "manager", "salesman"]
    status: Literal["active", "inactive"]


class TokenResponse(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"
    expires_in: int
    user: UserBrief


class MenuItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    parent_id: int | None
    position: int


class MeResponse(BaseModel):
    user: UserBrief
    menus: list[MenuItem]


class VerifyOtpResponse(BaseModel):
    reset_token: str
    expires_in: int
