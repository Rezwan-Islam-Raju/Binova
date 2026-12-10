import { StockLayersView } from "@/features/stock";
import { getStockLayers } from "@/features/stock/server/queries";
import { MENU } from "@/lib/constants";
import { requireMenu } from "@/lib/server/auth";
import { parseListParams } from "@/lib/search-params";

export default async function StockLayersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireMenu(MENU.STOCK);
  const params = parseListParams(await searchParams);
  const layersPage = await getStockLayers(params);

  return <StockLayersView layersPage={layersPage} />;
}
