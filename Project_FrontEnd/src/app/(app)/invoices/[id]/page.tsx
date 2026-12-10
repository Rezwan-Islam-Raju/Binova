import { notFound } from "next/navigation";
import { InvoiceDetailView } from "@/features/invoices";
import { getInvoice } from "@/features/invoices/server/queries";
import { getPaymentMethods } from "@/features/payments/server/queries";
import { MENU } from "@/lib/constants";
import { requireMenu } from "@/lib/server/auth";

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireMenu(MENU.SALES_INVOICES);
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const [invoice, paymentMethods] = await Promise.all([
    getInvoice(Number(id)),
    getPaymentMethods("active"),
  ]);
  return <InvoiceDetailView invoice={invoice} paymentMethods={paymentMethods} />;
}
