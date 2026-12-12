"""Business logic for users and roles (Module 2).

Rules:
- All actions only on users within your own tenant
- Email can never be changed
- An admin can't change their own role, or deactivate/delete themselves (prevents locking yourself out)
- Changing role resets menus to the new role's defaults
"""

from sqlalchemy import delete, func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.core.security import hash_password, verify_password
from app.models import User, UserMenu
from app.services.auth_service import copy_role_default_menus, find_user_by_email
from app.services.common import get_or_404, paginate

ROLES = [
    ("admin", "Admin", "Everything, including users, menu permissions and business settings."),
    ("manager", "Manager", "Day-to-day work. Exact access comes from menu permissions."),
    ("salesman", "Salesman", "Sales and customers. Exact access comes from menu permissions."),
]


# ---------- My profile ----------


def update_profile(db: Session, user: User, *, name: str) -> User:
    user.name = name
    db.commit()
    db.refresh(user)
    return user


def change_password(db: Session, user: User, *, current_password: str, new_password: str) -> None:
    if not verify_password(current_password, user.password_hash):
        raise AppError(400, "wrong_password", "Your current password is incorrect.")
    if current_password == new_password:
        raise AppError(400, "same_password", "Choose a password you haven't just used.")
    user.password_hash = hash_password(new_password)
    db.commit()


# ---------- User management (Admin) ----------


def list_users(
    db: Session, tenant_id: int, *, page: int, per_page: int, search: str | None, role: str | None, status: str | None
) -> tuple[list[User], dict[str, int]]:
    stmt = select(User).where(User.tenant_id == tenant_id)
    if role:
        stmt = stmt.where(User.role == role)
    if status:
        stmt = stmt.where(User.status == status)
    if search:
        pattern = f"%{search.lower()}%"
        stmt = stmt.where(or_(func.lower(User.name).like(pattern), func.lower(User.email).like(pattern)))
    return paginate(db, stmt.order_by(User.name, User.id), page=page, per_page=per_page)


def get_user(db: Session, tenant_id: int, user_id: int) -> User:
    return get_or_404(db, User, user_id, tenant_id, "User")


def create_user(db: Session, tenant_id: int, *, name: str, email: str, password: str, role: str) -> User:
    if find_user_by_email(db, email):
        raise AppError(409, "email_taken", "An account with this email already exists.")
    user = User(tenant_id=tenant_id, name=name, email=email.strip(), password_hash=hash_password(password), role=role)
    db.add(user)
    db.flush()
    copy_role_default_menus(db, user)
    db.commit()
    db.refresh(user)
    return user


def _ensure_not_self(actor: User, target: User, action: str) -> None:
    if actor.id == target.id:
        raise AppError(409, "cannot_change_self", f"You can't {action} your own account.")


def update_user(db: Session, actor: User, user_id: int, *, name: str | None, role: str | None) -> User:
    user = get_user(db, actor.tenant_id, user_id)
    if name is not None:
        user.name = name
    if role is not None and role != user.role:
        _ensure_not_self(actor, user, "change the role of")
        user.role = role
        # The new role's default menus; can be changed later in Menu permissions
        db.execute(delete(UserMenu).where(UserMenu.user_id == user.id))
        copy_role_default_menus(db, user)
    db.commit()
    db.refresh(user)
    return user


def set_status(db: Session, actor: User, user_id: int, *, status: str) -> User:
    user = get_user(db, actor.tenant_id, user_id)
    if status == "inactive":
        _ensure_not_self(actor, user, "deactivate")
    user.status = status
    db.commit()
    db.refresh(user)
    return user


def delete_user(db: Session, actor: User, user_id: int) -> None:
    user = get_user(db, actor.tenant_id, user_id)
    _ensure_not_self(actor, user, "delete")
    try:
        db.delete(user)
        db.commit()
    except IntegrityError as exc:
        # This user has created invoices, stock, payments etc: no delete to preserve records
        db.rollback()
        raise AppError(409, "user_has_records", "This user has created records. Deactivate the user instead.") from exc
