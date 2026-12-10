import { StockView, parseStockTab } from "@/features/stock";
import { getLowStock, getStock } from "@/features/stock/server/queries";
import { getCategories } from "@/features/categories/server/queries";
import { MENU } from "@/lib/constants";
import { requireMenu } from "@/lib/server/auth";
import { parseListParams } from "@/lib/search-params";

export default async function StockPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireMenu(MENU.STOCK);
  const params = parseListParams(await searchParams);
  const tab = parseStockTab(params.filters.tab);

  const [stockPage, categories] = await Promise.all([
    tab === "low" ? getLowStock(params) : getStock(params),
    getCategories(),
  ]);

  return <StockView tab={tab} stockPage={stockPage} categories={categories} />;
}
