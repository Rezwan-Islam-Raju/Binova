import { redirect } from "next/navigation";
import { MenuPermissionsPicker } from "@/features/menu-permissions";
import { getAllUsers } from "@/features/users/server/queries";
import { requireAdmin } from "@/lib/server/auth";

export default async function MenuPermissionsPage({
  searchParams,
}: {
  searchParams: Promise<{ user_id?: string }>;
}) {
  await requireAdmin();
  const { user_id } = await searchParams;
  if (user_id && /^\d+$/.test(user_id)) {
    redirect(`/settings/users/${user_id}/menus`);
  }

  const usersPage = await getAllUsers();
  return <MenuPermissionsPicker users={usersPage.items} />;
}
