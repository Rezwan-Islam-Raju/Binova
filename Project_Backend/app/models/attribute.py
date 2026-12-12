"""Product attributes: colors, units, sizes, weights — all four share the same structure."""

from sqlalchemy import Index, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, IdMixin, TimestampMixin, tenant_fk


class Color(IdMixin, TimestampMixin, Base):
    __tablename__ = "colors"
    tenant_id: Mapped[int] = tenant_fk("colors")
    name: Mapped[str] = mapped_column(String(50), nullable=False)


class Unit(IdMixin, TimestampMixin, Base):
    __tablename__ = "units"
    tenant_id: Mapped[int] = tenant_fk("units")
    name: Mapped[str] = mapped_column(String(50), nullable=False)


class Size(IdMixin, TimestampMixin, Base):
    __tablename__ = "sizes"
    tenant_id: Mapped[int] = tenant_fk("sizes")
    name: Mapped[str] = mapped_column(String(50), nullable=False)


class Weight(IdMixin, TimestampMixin, Base):
    """No table uses it via FK yet (open question in feature planning)."""

    __tablename__ = "weights"
    tenant_id: Mapped[int] = tenant_fk("weights")
    name: Mapped[str] = mapped_column(String(50), nullable=False)


ATTRIBUTE_MODELS = {"colors": Color, "units": Unit, "sizes": Size, "weights": Weight}

# Case-insensitive unique names: "Red" = "red"
for _table, _model in ATTRIBUTE_MODELS.items():
    Index(f"uq_{_table}_tenant_name", _model.tenant_id, func.lower(_model.name), unique=True)
