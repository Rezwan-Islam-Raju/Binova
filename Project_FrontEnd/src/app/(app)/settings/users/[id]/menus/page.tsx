import { notFound } from "next/navigation";
import { MenuPermissionEditor } from "@/features/menu-permissions";
import { getMenuTree, getRoleDefaultMenus, getUserMenus } from "@/features/menu-permissions/server/queries";
import { getUser } from "@/features/users/server/queries";
import { requireAdmin } from "@/lib/server/auth";

export default async function UserMenusPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const userId = Number(id);

  const user = await getUser(userId);
  const [menuTree, assigned, roleDefaults] = await Promise.all([
    getMenuTree(),
    getUserMenus(userId),
    getRoleDefaultMenus(user.role),
  ]);

  return (
    <MenuPermissionEditor
      user={user}
      menuTree={menuTree}
      initialMenuIds={assigned.menus.map((m) => m.id)}
      roleDefaultIds={roleDefaults.menus.map((m) => m.id)}
    />
  );
}
