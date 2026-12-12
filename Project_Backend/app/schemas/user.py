"""User and role requests/responses (module 2)."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict

from app.schemas.auth import Email, Name, Password

Role = Literal["admin", "manager", "salesman"]
Status = Literal["active", "inactive"]


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    tenant_id: int
    name: str
    email: str
    role: Role
    status: Status
    last_login_at: datetime | None
    created_at: datetime


# ---------- My profile ----------


class ProfileUpdate(BaseModel):
    """Email cannot be changed, so it is not here."""

    name: Name


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: Password


# ---------- User management (admin) ----------


class UserCreate(BaseModel):
    name: Name
    email: Email
    password: Password
    role: Role = "salesman"


class UserUpdate(BaseModel):
    """Name and role. Email cannot be changed."""

    name: Name | None = None
    role: Role | None = None


class UserStatusUpdate(BaseModel):
    status: Status


class RoleInfo(BaseModel):
    key: Role
    label: str
    description: str
