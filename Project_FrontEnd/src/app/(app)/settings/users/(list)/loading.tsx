import { TableSkeleton } from "@/components/ui";

export default function UsersLoading() {
  return <TableSkeleton rows={6} cols={5} />;
}
