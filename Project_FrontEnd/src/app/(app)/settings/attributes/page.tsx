import { AttributesView, parseAttributeType } from "@/features/attributes";
import { getAttributes } from "@/features/attributes/server/queries";
import { MENU } from "@/lib/constants";
import { requireMenu } from "@/lib/server/auth";

export default async function AttributesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireMenu(MENU.ATTRIBUTES);
  const params = await searchParams;
  const type = parseAttributeType(typeof params.type === "string" ? params.type : undefined);
  const search = typeof params.search === "string" ? params.search.trim() : "";
  const items = await getAttributes(type, search || undefined);

  return <AttributesView activeType={type} items={items} />;
}
