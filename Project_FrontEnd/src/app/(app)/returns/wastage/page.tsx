import { notFound } from "next/navigation";
import { getProducts } from "@/features/products/server/queries";
import { getWastage } from "@/features/returns/server/queries";
import { WastageView } from "@/features/returns";
import { MENU } from "@/lib/constants";
import { requireMenu } from "@/lib/server/auth";
import { parseListParams } from "@/lib/search-params";

export const metadata = { title: "Wastage" };

export default async function WastagePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireMenu(MENU.WASTAGE);
  const params = parseListParams(await searchParams);
  const [wastagePage, productsPage] = await Promise.all([
    getWastage(params).catch(() => null),
    getProducts({ page: 1, per_page: 200, filters: {} }).catch(() => null),
  ]);
  if (!wastagePage) notFound();
  return (
    <WastageView
      wastagePage={wastagePage}
      totalLoss={wastagePage.total_loss}
      products={productsPage?.items ?? []}
    />
  );
}
