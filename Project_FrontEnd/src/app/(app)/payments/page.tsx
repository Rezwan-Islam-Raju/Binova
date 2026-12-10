import { PaymentsView } from "@/features/payments";
import { getPayments } from "@/features/payments/server/queries";
import { getAllCustomers } from "@/features/customers/server/queries";
import { getPaymentMethods } from "@/features/payments/server/queries";
import { MENU } from "@/lib/constants";
import { requireMenu } from "@/lib/server/auth";
import { parseListParams } from "@/lib/search-params";

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireMenu(MENU.PAYMENTS);
  const params = parseListParams(await searchParams);

  const [paymentsPage, customersPage, paymentMethods] = await Promise.all([
    getPayments(params),
    getAllCustomers(),
    getPaymentMethods(),
  ]);

  return (
    <PaymentsView
      paymentsPage={paymentsPage}
      customers={customersPage.items}
      paymentMethods={paymentMethods}
    />
  );
}
