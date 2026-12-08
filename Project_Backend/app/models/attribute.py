"""প্রোডাক্ট অ্যাট্রিবিউট: colors, units, sizes, weights — চারটার একই গঠন।"""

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
    """এখনও কোনো টেবিল FK দিয়ে ব্যবহার করে না (ফিচার প্ল্যানিংয়ে খোলা প্রশ্ন)।"""

    __tablename__ = "weights"
    tenant_id: Mapped[int] = tenant_fk("weights")
    name: Mapped[str] = mapped_column(String(50), nullable=False)


ATTRIBUTE_MODELS = {"colors": Color, "units": Unit, "sizes": Size, "weights": Weight}

# কেস-ইনসেনসিটিভ ইউনিক নাম: "Red" = "red"
for _table, _model in ATTRIBUTE_MODELS.items():
    Index(f"uq_{_table}_tenant_name", _model.tenant_id, func.lower(_model.name), unique=True)
