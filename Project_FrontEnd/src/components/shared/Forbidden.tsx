import Link from "next/link";
import { Card, primaryButtonClass } from "@/components/ui";

export function Forbidden({
  title = "Access restricted",
  description = "You don’t have permission to open this page. Ask an admin if you need access.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <Card className="mx-auto my-8 max-w-lg p-8 text-center">
      <p className="m-0 font-mono text-[11px] tracking-[0.06em] text-sb-danger uppercase">403 · Forbidden</p>
      <h1 className="m-0 mt-2 font-display text-2xl font-semibold text-sb-text">{title}</h1>
      <p className="m-0 mt-2 text-sm text-sb-muted">{description}</p>
      <Link href="/dashboard" className={`${primaryButtonClass} mt-6`}>
        Back to dashboard
      </Link>
    </Card>
  );
}
