import { TableSkeleton } from "@/components/ui";

export default function InvoicesLoading() {
  return <TableSkeleton rows={8} cols={7} />;
}
