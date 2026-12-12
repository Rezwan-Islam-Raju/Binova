"""Menu permission requests and responses (module 3)."""

from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.auth import MenuItem
from app.schemas.user import Role


class MenuNode(BaseModel):
    """Menu tree: a parent and its submenus."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    position: int
    children: list["MenuNode"] = []


class UserMenusUpdate(BaseModel):
    menu_ids: Annotated[list[int], Field(max_length=200)]


class UserMenusResponse(BaseModel):
    user_id: int
    menus: list[MenuItem]


class RoleDefaultMenusResponse(BaseModel):
    role: Role
    menus: list[MenuItem]
