import { notFound } from "next/navigation";
import { getAllCustomers } from "@/features/customers/server/queries";
import { getReturns } from "@/features/returns/server/queries";
import { ReturnsView } from "@/features/returns";
import { MENU } from "@/lib/constants";
import { requireMenu } from "@/lib/server/auth";
import { parseListParams } from "@/lib/search-params";

export const metadata = { title: "Returns" };

export default async function ReturnsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireMenu(MENU.RETURNS);
  const params = parseListParams(await searchParams);
  const [returnsPage, customers] = await Promise.all([
    getReturns(params).catch(() => null),
    getAllCustomers().catch(() => null),
  ]);
  if (!returnsPage) notFound();
  return <ReturnsView returnsPage={returnsPage} customers={customers?.items ?? []} />;
}
