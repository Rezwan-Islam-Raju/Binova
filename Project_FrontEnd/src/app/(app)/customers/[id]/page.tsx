import { notFound } from "next/navigation";
import { CustomerLedgerView } from "@/features/customers";
import {
  getCustomer,
  getCustomerInvoices,
  getCustomerPayments,
} from "@/features/customers/server/queries";
import { MENU } from "@/lib/constants";
import { requireMenu } from "@/lib/server/auth";
import { parseListParams } from "@/lib/search-params";
import { getPaymentMethods } from "@/features/payments/server/queries";

export default async function CustomerLedgerPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireMenu(MENU.CUSTOMERS);
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();

  const sp = await searchParams;
  const listParams = parseListParams(sp);
  const tab = sp.tab === "payments" ? "payments" : "invoices";

  const [customer, invoicesPage, paymentsPage, paymentMethods] = await Promise.all([
    getCustomer(Number(id)),
    getCustomerInvoices(Number(id), listParams),
    getCustomerPayments(Number(id), listParams),
    getPaymentMethods("active"),
  ]);

  return (
    <CustomerLedgerView
      customer={customer}
      tab={tab}
      invoicesPage={invoicesPage}
      paymentsPage={paymentsPage}
      paymentMethods={paymentMethods}
    />
  );
}
