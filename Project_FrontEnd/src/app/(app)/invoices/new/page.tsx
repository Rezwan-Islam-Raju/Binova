import { InvoiceEditor } from "@/features/invoices";
import { getAllCustomers } from "@/features/customers/server/queries";
import { getPaymentMethods } from "@/features/payments/server/queries";
import { MENU } from "@/lib/constants";
import { requireMenu } from "@/lib/server/auth";

export default async function NewInvoicePage() {
  await requireMenu(MENU.SALES_INVOICES);
  const [customersPage, paymentMethods] = await Promise.all([
    getAllCustomers(),
    getPaymentMethods("active"),
  ]);
  return (
    <InvoiceEditor customers={customersPage.items} paymentMethods={paymentMethods} />
  );
}
