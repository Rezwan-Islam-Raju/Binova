import { notFound } from "next/navigation";
import { getExpenseCategories, getExpenses } from "@/features/expenses/server/queries";
import { ExpensesView } from "@/features/expenses";
import { MENU } from "@/lib/constants";
import { requireMenu } from "@/lib/server/auth";
import { parseListParams } from "@/lib/search-params";

export const metadata = { title: "Expenses" };

export default async function ExpensesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireMenu(MENU.EXPENSES);
  const params = parseListParams(await searchParams);
  const [expensesPage, categories] = await Promise.all([
    getExpenses(params).catch(() => null),
    getExpenseCategories().catch(() => []),
  ]);
  if (!expensesPage) notFound();
  return <ExpensesView expensesPage={expensesPage} categories={categories} />;
}
