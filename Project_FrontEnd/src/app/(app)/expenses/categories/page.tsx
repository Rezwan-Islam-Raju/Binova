import { getExpenseCategories } from "@/features/expenses/server/queries";
import { ExpenseCategoriesView } from "@/features/expenses";
import { MENU } from "@/lib/constants";
import { requireMenu } from "@/lib/server/auth";

export const metadata = { title: "Expense categories" };

export default async function ExpenseCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireMenu(MENU.EXPENSES);
  const params = await searchParams;
  const hasSearch = Boolean(
    typeof params.search === "string" ? params.search.trim() : params.search?.[0]?.trim(),
  );
  const categories = await getExpenseCategories().catch(() => []);
  const filtered = hasSearch
    ? categories.filter((c) =>
        c.name.toLowerCase().includes(
          String(Array.isArray(params.search) ? params.search[0] : params.search).toLowerCase(),
        ),
      )
    : categories;
  return <ExpenseCategoriesView categories={filtered} hasSearch={hasSearch} />;
}
