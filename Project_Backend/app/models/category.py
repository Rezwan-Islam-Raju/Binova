from sqlalchemy import Index, Integer, String, func, text
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, IdMixin, TimestampMixin, tenant_fk


class Category(IdMixin, TimestampMixin, Base):
    __tablename__ = "categories"

    tenant_id: Mapped[int] = tenant_fk("categories")
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    image_url: Mapped[str | None] = mapped_column(String(500))
    position: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))


Index("uq_categories_tenant_name", Category.tenant_id, func.lower(Category.name), unique=True)
Index("ix_categories_tenant_position", Category.tenant_id, Category.position)
