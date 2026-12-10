import { TableSkeleton } from "@/components/ui";

export default function PaymentsLoading() {
  return <TableSkeleton rows={8} cols={7} />;
}
