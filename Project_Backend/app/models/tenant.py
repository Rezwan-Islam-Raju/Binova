from sqlalchemy import CheckConstraint
from sqlalchemy.orm import Mapped

from app.models.base import Base, IdMixin, TimestampMixin, status_column


class Tenant(IdMixin, TimestampMixin, Base):
    """Each business. The business name is in business_settings."""

    __tablename__ = "tenants"
    __table_args__ = (CheckConstraint("status IN ('active', 'inactive')", name="ck_tenants_status"),)

    status: Mapped[str] = status_column()
