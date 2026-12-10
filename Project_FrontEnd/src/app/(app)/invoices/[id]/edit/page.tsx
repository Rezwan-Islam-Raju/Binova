import { notFound, redirect } from "next/navigation";
import { InvoiceEditor } from "@/features/invoices";
import { getInvoice } from "@/features/invoices/server/queries";
import { getAllCustomers } from "@/features/customers/server/queries";
import { getPaymentMethods } from "@/features/payments/server/queries";
import { MENU } from "@/lib/constants";
import { requireMenu } from "@/lib/server/auth";

export default async function EditInvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireMenu(MENU.SALES_INVOICES);
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();

  const [invoice, customersPage, paymentMethods] = await Promise.all([
    getInvoice(Number(id)),
    getAllCustomers(),
    getPaymentMethods("active"),
  ]);
  if (invoice.status !== "draft") redirect(`/invoices/${invoice.id}`);

  return (
    <InvoiceEditor
      invoice={invoice}
      customers={customersPage.items}
      paymentMethods={paymentMethods}
    />
  );
}
