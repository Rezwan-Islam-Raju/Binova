from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, Index, SmallInteger, String, UniqueConstraint, func, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, IdMixin, TimestampMixin, fk, status_column, tenant_fk


class User(IdMixin, TimestampMixin, Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint("role IN ('admin', 'manager', 'salesman')", name="ck_users_role"),
        CheckConstraint("status IN ('active', 'inactive')", name="ck_users_status"),
    )

    tenant_id: Mapped[int] = tenant_fk("users")
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    email: Mapped[str] = mapped_column(String(150), nullable=False)  # পরিবর্তন করা যাবে না (অ্যাপ লেভেল)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(20), nullable=False, server_default="admin")
    status: Mapped[str] = status_column()
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    tenant = relationship("Tenant")
    menu_links = relationship("UserMenu", back_populates="user", cascade="all, delete-orphan", passive_deletes=True)


# কেস-ইনসেনসিটিভ ইউনিক ইমেইল (লগইন লুকআপ)
Index("uq_users_email", func.lower(User.email), unique=True)
Index("ix_users_tenant", User.tenant_id)


class PasswordResetOtp(IdMixin, TimestampMixin, Base):
    __tablename__ = "password_reset_otps"
    __table_args__ = (CheckConstraint("attempts >= 0", name="ck_password_reset_otps_attempts"),)

    user_id: Mapped[int] = fk("users.id", "fk_password_reset_otps_user", ondelete="CASCADE")
    otp_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    attempts: Mapped[int] = mapped_column(SmallInteger, nullable=False, server_default=text("0"))
    verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    user = relationship("User")


class TokenBlacklist(IdMixin, TimestampMixin, Base):
    __tablename__ = "token_blacklist"
    __table_args__ = (UniqueConstraint("jti", name="uq_token_blacklist_jti"),)

    jti: Mapped[str] = mapped_column(String(64), nullable=False)
    user_id: Mapped[int] = fk("users.id", "fk_token_blacklist_user", ondelete="CASCADE")
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
