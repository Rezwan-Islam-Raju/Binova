import { TableSkeleton } from "@/components/ui";

export default function CustomersLoading() {
  return <TableSkeleton rows={8} cols={6} />;
}
