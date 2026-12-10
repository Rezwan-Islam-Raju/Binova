import { InvoicesView } from "@/features/invoices";
import { getInvoices } from "@/features/invoices/server/queries";
import { getAllCustomers } from "@/features/customers/server/queries";
import { MENU } from "@/lib/constants";
import { requireMenu } from "@/lib/server/auth";
import { parseListParams } from "@/lib/search-params";

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireMenu(MENU.SALES_INVOICES);
  const params = parseListParams(await searchParams);

  const [invoicesPage, customersPage] = await Promise.all([
    getInvoices(params),
    getAllCustomers(),
  ]);

  return <InvoicesView invoicesPage={invoicesPage} customers={customersPage.items} />;
}
