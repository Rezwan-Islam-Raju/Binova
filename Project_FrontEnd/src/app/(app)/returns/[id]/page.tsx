import { notFound } from "next/navigation";
import { getReturn } from "@/features/returns/server/queries";
import { ReturnDetailView } from "@/features/returns";
import { MENU } from "@/lib/constants";
import { requireMenu } from "@/lib/server/auth";

export const metadata = { title: "Return" };

export default async function ReturnDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireMenu(MENU.RETURNS);
  const { id } = await params;
  const detail = await getReturn(Number(id)).catch(() => null);
  if (!detail) notFound();
  return <ReturnDetailView detail={detail} />;
}
