"""মডিউল ৬: প্রোডাক্ট ক্যাটাগরি। লজিক services/category_service.py-তে।"""

from typing import Annotated

from fastapi import APIRouter, Depends, Query, UploadFile, status

from app.api.async_session import AsyncSessionRoute
from app.api.deps import DbSession, require_menu
from app.models import User
from app.schemas.category import CategoryResponse, CategoryWrite, ReorderRequest
from app.schemas.common import ErrorResponse
from app.services import category_service as service

router = APIRouter(route_class=AsyncSessionRoute)

MenuUser = Annotated[User, Depends(require_menu("Categories"))]
_errors = {code: {"model": ErrorResponse} for code in (401, 403, 404, 409, 413, 415, 422)}


@router.get("", response_model=list[CategoryResponse], responses=_errors)
def list_categories(
    user: MenuUser, db: DbSession, search: Annotated[str | None, Query(max_length=100)] = None
) -> list[CategoryResponse]:
    """`position` অনুযায়ী পুরো তালিকা (Drag & Drop-এর জন্য, পেজিনেশন নেই)।"""
    return [CategoryResponse.model_validate(c) for c in service.list_categories(db, user.tenant_id, search)]


@router.post("", response_model=CategoryResponse, status_code=status.HTTP_201_CREATED, responses=_errors)
def create_category(body: CategoryWrite, user: MenuUser, db: DbSession) -> CategoryResponse:
    """নতুন ক্যাটাগরি তালিকার শেষে যোগ হয়।"""
    return CategoryResponse.model_validate(service.create_category(db, user.tenant_id, body.name))


# /reorder আগে, /{category_id} পরে
@router.put("/reorder", response_model=list[CategoryResponse], responses=_errors)
def reorder_categories(body: ReorderRequest, user: MenuUser, db: DbSession) -> list[CategoryResponse]:
    """Drag & Drop-এর পর পুরো ক্রম: সব ক্যাটাগরির id, প্রথমটা সবার আগে।"""
    return [CategoryResponse.model_validate(c) for c in service.reorder(db, user.tenant_id, body.ids)]


@router.get("/{category_id}", response_model=CategoryResponse, responses=_errors)
def get_category(category_id: int, user: MenuUser, db: DbSession) -> CategoryResponse:
    """একটা ক্যাটাগরি।"""
    return CategoryResponse.model_validate(service.get_category(db, user.tenant_id, category_id))


@router.patch("/{category_id}", response_model=CategoryResponse, responses=_errors)
def update_category(category_id: int, body: CategoryWrite, user: MenuUser, db: DbSession) -> CategoryResponse:
    """নাম বদল; কেস-ইনসেনসিটিভ ইউনিক (409)।"""
    return CategoryResponse.model_validate(service.update_category(db, user.tenant_id, category_id, body.name))


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT, responses=_errors)
def delete_category(category_id: int, user: MenuUser, db: DbSession) -> None:
    """প্রোডাক্ট থাকলে ডিলিট নয় (409)।"""
    service.delete_category(db, user.tenant_id, category_id)


@router.post("/{category_id}/image", response_model=CategoryResponse, responses=_errors)
def upload_category_image(category_id: int, file: UploadFile, user: MenuUser, db: DbSession) -> CategoryResponse:
    """PNG, JPG বা WEBP (অপশনাল); পুরনো ইমেজ মুছে যায়।"""
    return CategoryResponse.model_validate(service.set_image(db, user.tenant_id, category_id, file))


@router.delete("/{category_id}/image", response_model=CategoryResponse, responses=_errors)
def delete_category_image(category_id: int, user: MenuUser, db: DbSession) -> CategoryResponse:
    """ক্যাটাগরির ইমেজ মুছে ফেলা।"""
    return CategoryResponse.model_validate(service.remove_image(db, user.tenant_id, category_id))
