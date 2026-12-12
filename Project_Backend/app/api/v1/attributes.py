"""Module 5: product attributes. `{attr_type}` = colors / units / sizes / weights."""

from typing import Annotated

from fastapi import APIRouter, Depends, Query, status

from app.api.async_session import AsyncSessionRoute
from app.api.deps import DbSession, require_menu
from app.models import User
from app.schemas.attribute import AttributeResponse, AttributeType, AttributeWrite
from app.schemas.common import ErrorResponse
from app.services import attribute_service as service

router = APIRouter(route_class=AsyncSessionRoute)

MenuUser = Annotated[User, Depends(require_menu("Attributes"))]
_errors = {code: {"model": ErrorResponse} for code in (401, 403, 404, 409, 422)}


@router.get("/{attr_type}", response_model=list[AttributeResponse], responses=_errors)
def list_attributes(
    attr_type: AttributeType, user: MenuUser, db: DbSession, search: Annotated[str | None, Query(max_length=50)] = None
) -> list[AttributeResponse]:
    """Full list sorted by name (for dropdowns, no pagination)."""
    return [AttributeResponse.model_validate(a) for a in service.list_attributes(db, attr_type, user.tenant_id, search)]


@router.post("/{attr_type}", response_model=AttributeResponse, status_code=status.HTTP_201_CREATED, responses=_errors)
def create_attribute(attr_type: AttributeType, body: AttributeWrite, user: MenuUser, db: DbSession) -> AttributeResponse:
    """Name is case-insensitively unique: if "Red" exists, "red" is rejected (409)."""
    return AttributeResponse.model_validate(service.create_attribute(db, attr_type, user.tenant_id, body.name))


@router.patch("/{attr_type}/{item_id}", response_model=AttributeResponse, responses=_errors)
def update_attribute(
    attr_type: AttributeType, item_id: int, body: AttributeWrite, user: MenuUser, db: DbSession
) -> AttributeResponse:
    """Rename; name is case-insensitively unique (409)."""
    return AttributeResponse.model_validate(service.update_attribute(db, attr_type, user.tenant_id, item_id, body.name))


@router.delete("/{attr_type}/{item_id}", status_code=status.HTTP_204_NO_CONTENT, responses=_errors)
def delete_attribute(attr_type: AttributeType, item_id: int, user: MenuUser, db: DbSession) -> None:
    """Cannot delete if used by products (409)."""
    service.delete_attribute(db, attr_type, user.tenant_id, item_id)
