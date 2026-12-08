from sqlalchemy import CheckConstraint, Integer, String, UniqueConstraint, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, IdMixin, TimestampMixin, fk, tenant_fk


class Menu(IdMixin, TimestampMixin, Base):
    """পুরো সিস্টেমের মেনু (tenant_id নেই)।"""

    __tablename__ = "menus"

    name: Mapped[str] = mapped_column(String(100), nullable=False)
    parent_id: Mapped[int | None] = fk("menus.id", "fk_menus_parent", nullable=True)
    position: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))

    parent = relationship("Menu", remote_side="Menu.id", back_populates="children")
    children = relationship("Menu", back_populates="parent", order_by="Menu.position")


class UserMenu(IdMixin, TimestampMixin, Base):
    """কোন ইউজার কোন মেনু দেখতে পারবে (users ↔ menus, many-to-many)।"""

    __tablename__ = "user_menus"
    __table_args__ = (UniqueConstraint("user_id", "menu_id", name="uq_user_menus_user_menu"),)

    tenant_id: Mapped[int] = tenant_fk("user_menus")
    user_id: Mapped[int] = fk("users.id", "fk_user_menus_user", ondelete="CASCADE")
    menu_id: Mapped[int] = fk("menus.id", "fk_user_menus_menu")

    user = relationship("User", back_populates="menu_links")
    menu = relationship("Menu")


class RoleDefaultMenu(IdMixin, TimestampMixin, Base):
    """প্রতিটা রোলের ডিফল্ট মেনু (পুরো সিস্টেমের জন্য একটাই তালিকা)।"""

    __tablename__ = "role_default_menus"
    __table_args__ = (
        CheckConstraint("role IN ('admin', 'manager', 'salesman')", name="ck_role_default_menus_role"),
        UniqueConstraint("role", "menu_id", name="uq_role_default_menus_role_menu"),
    )

    role: Mapped[str] = mapped_column(String(20), nullable=False)
    menu_id: Mapped[int] = fk("menus.id", "fk_role_default_menus_menu")

    menu = relationship("Menu")
