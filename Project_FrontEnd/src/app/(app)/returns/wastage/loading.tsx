import { TableSkeleton } from "@/components/ui";

export default function ProductsLoading() {
  return <TableSkeleton rows={8} cols={6} />;
}
