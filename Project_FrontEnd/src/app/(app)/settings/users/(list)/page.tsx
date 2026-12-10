import { UsersView } from "@/features/users";
import { getRoles, getUsers } from "@/features/users/server/queries";
import { parseListParams } from "@/lib/search-params";
import { requireAdmin } from "@/lib/server/auth";

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const me = await requireAdmin();
  const params = parseListParams(await searchParams);
  const [usersPage, roles] = await Promise.all([getUsers(params), getRoles()]);

  return <UsersView usersPage={usersPage} roles={roles} currentUserId={me.user.id} />;
}
