import { redirect } from "next/navigation";
import { PaymentMethodsView } from "@/features/payments";
import { getPaymentMethods } from "@/features/payments/server/queries";
import { MENU, ROLE } from "@/lib/constants";
import { requireMenu } from "@/lib/server/auth";

export default async function PaymentMethodsPage() {
  const me = await requireMenu(MENU.PAYMENT_METHODS);
  if (me.user.role !== ROLE.ADMIN) redirect("/forbidden");
  const methods = await getPaymentMethods();
  return <PaymentMethodsView methods={methods} />;
}
