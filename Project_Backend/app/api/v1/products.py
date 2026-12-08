"""মডিউল ৭: প্রোডাক্ট। শুধু রিকোয়েস্ট ও রেসপন্স; লজিক services/product_service.py-তে।"""

from typing import Annotated

from fastapi import APIRouter, Depends, Query, UploadFile, status

from app.api.async_session import AsyncSessionRoute
from app.api.deps import DbSession, Paging, require_any_menu, require_menu
from app.models import User
from app.schemas.common import ErrorResponse, MessageResponse, Page, PageMeta
from app.schemas.product import (
    ProductCreate,
    ProductReorder,
    ProductResponse,
    ProductStatus,
    ProductStatusUpdate,
    ProductUpdate,
    Ref,
)
from app.services import product_service as service
from app.services.product_service import ProductView

router = APIRouter(route_class=AsyncSessionRoute)

MenuUser = Annotated[User, Depends(require_menu("Products"))]
# তালিকা শুধু পড়া: বিক্রেতা (Sales invoices) ইনভয়েসে প্রোডাক্ট খুঁজতে পারে, Products মেনু ছাড়াই
ListUser = Annotated[User, Depends(require_any_menu("Products", "Sales invoices"))]
_errors = {code: {"model": ErrorResponse} for code in (401, 403, 404, 409, 413, 415, 422)}


def _out(view: ProductView) -> ProductResponse:
    p = view.product
    ref = lambda obj: Ref.model_validate(obj) if obj is not None else None  # noqa: E731
    return ProductResponse(
        id=p.id,
        code=p.code,
        name=p.name,
        category=Ref.model_validate(p.category),
        unit=ref(p.unit),
        color=ref(p.color),
        size=ref(p.size),
        sales_price=p.sales_price,
        image_url=p.image_url,
        status=p.status,
        position=p.position,
        stock=view.stock,
        is_low_stock=view.is_low_stock,
        created_at=p.created_at,
        updated_at=p.updated_at,
    )


@router.get("", response_model=Page[ProductResponse], responses=_errors)
def list_products(
    user: ListUser,
    db: DbSession,
    paging: Paging,
    category_id: Annotated[int | None, Query()] = None,
    product_status: Annotated[ProductStatus | None, Query(alias="status")] = None,
    low_stock: Annotated[bool | None, Query(description="true = শুধু লো স্টক, false = লো স্টক বাদে")] = None,
) -> Page[ProductResponse]:
    """`position` অনুযায়ী; search = নাম বা কোড। প্রতিটা প্রোডাক্টের বর্তমান স্টকসহ।
    Products **বা** Sales invoices মেনু থাকলেই (ইনভয়েসে প্রোডাক্ট খোঁজার জন্য); বাকি প্রোডাক্ট API-তে Products লাগে।"""
    items, meta = service.list_products(
        db,
        user.tenant_id,
        page=paging.page,
        per_page=paging.per_page,
        search=paging.search,
        category_id=category_id,
        status=product_status,
        low_stock=low_stock,
    )
    return Page[ProductResponse](items=[_out(v) for v in items], meta=PageMeta(**meta))


@router.post("", response_model=ProductResponse, status_code=status.HTTP_201_CREATED, responses=_errors)
def create_product(body: ProductCreate, user: MenuUser, db: DbSession) -> ProductResponse:
    """কোড (PRD-0001…) ব্যাকএন্ড তৈরি করে; নতুন প্রোডাক্ট তালিকার শেষে।"""
    return _out(service.create_product(db, user.tenant_id, body.model_dump()))


# /reorder আগে, /{product_id} পরে
@router.put("/reorder", response_model=MessageResponse, responses=_errors)
def reorder_products(body: ProductReorder, user: MenuUser, db: DbSession) -> MessageResponse:
    """Drag & Drop: সাজানো প্রোডাক্টগুলো নিজেদের আগের জায়গার মধ্যেই নতুন ক্রমে বসে।"""
    service.reorder(db, user.tenant_id, body.ids)
    return MessageResponse(message="Order saved.")


@router.get("/{product_id}", response_model=ProductResponse, responses=_errors)
def get_product(product_id: int, user: MenuUser, db: DbSession) -> ProductResponse:
    """একটা প্রোডাক্ট, বর্তমান স্টক ও লো স্টকসহ।"""
    return _out(service.get_product(db, user.tenant_id, product_id))


@router.patch("/{product_id}", response_model=ProductResponse, responses=_errors)
def update_product(product_id: int, body: ProductUpdate, user: MenuUser, db: DbSession) -> ProductResponse:
    """শুধু পাঠানো ফিল্ড বদলায়। কোড বদলানো যায় না।"""
    return _out(service.update_product(db, user.tenant_id, product_id, body.model_dump(exclude_unset=True)))


@router.patch("/{product_id}/status", response_model=ProductResponse, responses=_errors)
def set_product_status(product_id: int, body: ProductStatusUpdate, user: MenuUser, db: DbSession) -> ProductResponse:
    """Active / Inactive। Inactive প্রোডাক্ট বিক্রি করা যায় না।"""
    return _out(service.set_status(db, user.tenant_id, product_id, body.status))


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT, responses=_errors)
def delete_product(product_id: int, user: MenuUser, db: DbSession) -> None:
    """স্টক বা সেলস হিস্ট্রি থাকলে ডিলিট নয় (409); তখন Inactive করুন।"""
    service.delete_product(db, user.tenant_id, product_id)


@router.post("/{product_id}/image", response_model=ProductResponse, responses=_errors)
def upload_product_image(product_id: int, file: UploadFile, user: MenuUser, db: DbSession) -> ProductResponse:
    """PNG, JPG বা WEBP (সর্বোচ্চ ২ MB); পুরনো ইমেজ মুছে যায়।"""
    return _out(service.set_image(db, user.tenant_id, product_id, file))


@router.delete("/{product_id}/image", response_model=ProductResponse, responses=_errors)
def delete_product_image(product_id: int, user: MenuUser, db: DbSession) -> ProductResponse:
    """প্রোডাক্টের ইমেজ মুছে ফেলা।"""
    return _out(service.remove_image(db, user.tenant_id, product_id))
