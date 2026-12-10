import Link from "next/link";
import { primaryButtonClass } from "@/components/ui";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-sb-bg px-4 text-center text-sb-text">
      <div className="max-w-md border border-sb-border bg-sb-card p-8">
        <p className="m-0 font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">404 · Not found</p>
        <h1 className="m-0 mt-2 font-display text-2xl font-semibold tracking-tight text-sb-text">
          We couldn’t find that page.
        </h1>
        <p className="m-0 mt-2 text-sm text-sb-muted">
          The page or record you requested does not exist or may have been removed.
        </p>
        <Link href="/dashboard" className={`${primaryButtonClass} mt-6`}>
          Go to dashboard
        </Link>
      </div>
    </main>
  );
}
