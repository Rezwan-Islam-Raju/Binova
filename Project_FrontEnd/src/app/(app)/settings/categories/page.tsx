import { CategoriesView } from "@/features/categories";
import { getCategories } from "@/features/categories/server/queries";
import { MENU } from "@/lib/constants";
import { requireMenu } from "@/lib/server/auth";
import { parseListParams } from "@/lib/search-params";

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireMenu(MENU.CATEGORIES);
  const params = parseListParams(await searchParams);
  const categories = await getCategories(params.search);

  return <CategoriesView categories={categories} hasSearch={Boolean(params.search)} />;
}
