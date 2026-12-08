"""ইউজার ও রোলের রিকোয়েস্ট ও রেসপন্স (মডিউল ২)।"""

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


# ---------- মাই প্রোফাইল ----------


class ProfileUpdate(BaseModel):
    """Email বদলানো যায় না, তাই এখানে নেই।"""

    name: Name


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: Password


# ---------- ইউজার ম্যানেজমেন্ট (Admin) ----------


class UserCreate(BaseModel):
    name: Name
    email: Email
    password: Password
    role: Role = "salesman"


class UserUpdate(BaseModel):
    """নাম ও রোল। Email বদলানো যায় না।"""

    name: Name | None = None
    role: Role | None = None


class UserStatusUpdate(BaseModel):
    status: Status


class RoleInfo(BaseModel):
    key: Role
    label: str
    description: str
