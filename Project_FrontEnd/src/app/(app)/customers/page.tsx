import { CustomersView, parseCustomerTab } from "@/features/customers";
import {
  getCustomers,
  getDueCustomers,
} from "@/features/customers/server/queries";
import { MENU } from "@/lib/constants";
import { requireMenu } from "@/lib/server/auth";
import { parseListParams } from "@/lib/search-params";

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireMenu(MENU.CUSTOMERS);
  const params = parseListParams(await searchParams);
  const tab = parseCustomerTab(params.filters.tab);
  const customersPage =
    tab === "due" ? await getDueCustomers(params) : await getCustomers(params);

  return <CustomersView tab={tab} customersPage={customersPage} />;
}
