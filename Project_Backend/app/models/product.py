from decimal import Decimal

from sqlalchemy import CheckConstraint, Index, Integer, String, UniqueConstraint, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, IdMixin, TimestampMixin, fk, money, status_column, tenant_fk


class Product(IdMixin, TimestampMixin, Base):
    __tablename__ = "products"
    __table_args__ = (
        UniqueConstraint("tenant_id", "code", name="uq_products_tenant_code"),
        CheckConstraint("sales_price >= 0", name="ck_products_sales_price"),
        CheckConstraint("status IN ('active', 'inactive')", name="ck_products_status"),
    )

    tenant_id: Mapped[int] = tenant_fk("products")
    code: Mapped[str] = mapped_column(String(30), nullable=False)  # auto-generated in the backend
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    # If products exist, this will block deleting the category / attribute
    category_id: Mapped[int] = fk("categories.id", "fk_products_category", ondelete="RESTRICT")
    unit_id: Mapped[int | None] = fk("units.id", "fk_products_unit", nullable=True, ondelete="RESTRICT")
    color_id: Mapped[int | None] = fk("colors.id", "fk_products_color", nullable=True, ondelete="RESTRICT")
    size_id: Mapped[int | None] = fk("sizes.id", "fk_products_size", nullable=True, ondelete="RESTRICT")
    sales_price: Mapped[Decimal] = money(default=False)
    image_url: Mapped[str | None] = mapped_column(String(500))
    status: Mapped[str] = status_column()
    position: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))

    category = relationship("Category")
    unit = relationship("Unit")
    color = relationship("Color")
    size = relationship("Size")


Index("ix_products_tenant_position", Product.tenant_id, Product.position)
Index("ix_products_category_position", Product.category_id, Product.position)
