from sqlalchemy import CheckConstraint
from sqlalchemy.orm import Mapped

from app.models.base import Base, IdMixin, TimestampMixin, status_column


class Tenant(IdMixin, TimestampMixin, Base):
    """প্রতিটা বিজনেস। বিজনেসের নাম business_settings-এ।"""

    __tablename__ = "tenants"
    __table_args__ = (CheckConstraint("status IN ('active', 'inactive')", name="ck_tenants_status"),)

    status: Mapped[str] = status_column()
