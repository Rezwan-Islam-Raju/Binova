import {
  DashboardView,
  getDashboardSummary,
  getDueCustomers,
  getLowStock,
  getRecentExpenses,
  getRecentInvoices,
} from "@/features/dashboard";
import { MENU } from "@/lib/constants";
import { requireMenu } from "@/lib/server/auth";
import { parseListParams } from "@/lib/search-params";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireMenu(MENU.DASHBOARD);
  const params = await searchParams;
  const list = parseListParams(params);

  const [summary, lowStock, recentInvoices, dueCustomers, recentExpenses] = await Promise.all([
    getDashboardSummary((params.period as string | undefined) ?? "month", list.from, list.to),
    getLowStock().catch(() => []),
    getRecentInvoices().catch(() => []),
    getDueCustomers().catch(() => []),
    getRecentExpenses().catch(() => []),
  ]);

  return (
    <DashboardView
      summary={summary}
      lowStock={lowStock}
      recentInvoices={recentInvoices}
      dueCustomers={dueCustomers}
      recentExpenses={recentExpenses}
    />
  );
}
