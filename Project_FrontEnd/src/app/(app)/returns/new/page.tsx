import { notFound } from "next/navigation";
import { getInvoices } from "@/features/invoices/server/queries";
import { getPaymentMethods } from "@/features/payments/server/queries";
import { getReturnableItems, ReturnInvoicePicker, ReturnWizard } from "@/features/returns";
import { MENU } from "@/lib/constants";
import { requireMenu } from "@/lib/server/auth";
import { ApiError } from "@/lib/errors";

export const metadata = { title: "New return" };

export default async function NewReturnPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireMenu(MENU.RETURNS);
  const params = await searchParams;
  const invoiceId = Number(params.invoice_id);

  if (!Number.isFinite(invoiceId) || invoiceId <= 0) {
    const invoicePage = await getInvoices({
      page: 1,
      per_page: 100,
      filters: { status: "completed" },
    }).catch(() => null);
    if (!invoicePage) notFound();
    return (
      <ReturnInvoicePicker
        invoices={invoicePage.items.filter((i) => i.status === "completed")}
      />
    );
  }

  const [returnable, methods] = await Promise.all([
    getReturnableItems(invoiceId).catch((e) => {
      if (e instanceof ApiError && e.status === 404) notFound();
      throw e;
    }),
    getPaymentMethods().catch(() => []),
  ]);
  return <ReturnWizard returnable={returnable} paymentMethods={methods} />;
}
