"""Business logic for menu permissions (Module 3)."""

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.models import Menu, RoleDefaultMenu, User, UserMenu
from app.services.auth_service import get_user_menus


def user_has_menu(db: Session, user_id: int, menu_name: str) -> bool:
    return (
        db.scalar(
            select(UserMenu.id)
            .join(Menu, Menu.id == UserMenu.menu_id)
            .where(UserMenu.user_id == user_id, Menu.name == menu_name)
            .limit(1)
        )
        is not None
    )


def menu_tree(db: Session) -> list[dict]:
    """All system menus, in parent -> sub-menu form."""
    menus = list(db.scalars(select(Menu).order_by(Menu.position, Menu.id)))
    nodes = {m.id: {"id": m.id, "name": m.name, "position": m.position, "children": []} for m in menus}
    roots = []
    for menu in menus:
        if menu.parent_id is None:
            roots.append(nodes[menu.id])
        elif menu.parent_id in nodes:
            nodes[menu.parent_id]["children"].append(nodes[menu.id])
    return roots


def list_user_menus(db: Session, user: User) -> list[Menu]:
    return get_user_menus(db, user.id)


def replace_user_menus(db: Session, user: User, menu_ids: list[int]) -> list[Menu]:
    """Replace the user's entire menu list.

    Giving a sub-menu automatically adds its parent (otherwise it can't be shown in the sidebar).
    """
    wanted = set(menu_ids)
    found = {m.id: m for m in db.scalars(select(Menu).where(Menu.id.in_(wanted)))} if wanted else {}
    missing = wanted - found.keys()
    if missing:
        raise AppError(422, "menu_not_found", "Some menus don't exist.", {"menu_ids": sorted(missing)})

    wanted |= {m.parent_id for m in found.values() if m.parent_id is not None}

    db.execute(delete(UserMenu).where(UserMenu.user_id == user.id))
    db.add_all(UserMenu(tenant_id=user.tenant_id, user_id=user.id, menu_id=menu_id) for menu_id in sorted(wanted))
    db.commit()
    return get_user_menus(db, user.id)


def role_default_menus(db: Session, role: str) -> list[Menu]:
    return list(
        db.scalars(
            select(Menu)
            .join(RoleDefaultMenu, RoleDefaultMenu.menu_id == Menu.id)
            .where(RoleDefaultMenu.role == role)
            .order_by(Menu.parent_id.nulls_first(), Menu.position, Menu.id)
        )
    )
