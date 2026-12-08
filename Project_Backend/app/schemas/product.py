"""প্রোডাক্ট (মডিউল ৭)।"""

from datetime import datetime
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

ProductName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=150)]
Price = Annotated[Decimal, Field(ge=0, max_digits=14, decimal_places=2)]
ProductStatus = Literal["active", "inactive"]


class ProductCreate(BaseModel):
    """কোড পাঠাতে হয় না; ব্যাকএন্ড নিজে তৈরি করে।"""

    name: ProductName
    category_id: int
    unit_id: int | None = None
    color_id: int | None = None
    size_id: int | None = None
    sales_price: Price
    status: ProductStatus = "active"


class ProductUpdate(BaseModel):
    """যে ফিল্ড পাঠানো হবে শুধু সেটাই বদলাবে। অ্যাট্রিবিউট সরাতে null পাঠান।"""

    name: ProductName | None = None
    category_id: int | None = None
    unit_id: int | None = None
    color_id: int | None = None
    size_id: int | None = None
    sales_price: Price | None = None


class ProductStatusUpdate(BaseModel):
    status: ProductStatus


class ProductReorder(BaseModel):
    """Drag & Drop: যে প্রোডাক্টগুলো সাজানো হলো, নতুন ক্রমে।
    এগুলো নিজেদের আগের জায়গাগুলোর মধ্যেই অদলবদল হয় (পেজ বা ক্যাটাগরি ধরে সাজানো যায়)।"""

    ids: Annotated[list[int], Field(min_length=1, max_length=500)]


class Ref(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


class ProductResponse(BaseModel):
    id: int
    code: str
    name: str
    category: Ref
    unit: Ref | None
    color: Ref | None
    size: Ref | None
    sales_price: Decimal
    image_url: str | None
    status: ProductStatus
    position: int
    stock: Decimal = Field(description="সব FIFO লেয়ারের remaining_quantity যোগফল")
    is_low_stock: bool = Field(description="স্টক বিজনেস সেটিংসের Lowest Quantity-র সমান বা কম")
    created_at: datetime
    updated_at: datetime
