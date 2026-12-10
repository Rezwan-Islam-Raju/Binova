"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en" data-theme="dark">
      <body className="flex min-h-screen items-center justify-center bg-sb-bg px-4 text-sb-text">
        <div role="alert" className="max-w-md border border-sb-danger-border bg-sb-card p-8 text-center">
          <p className="m-0 font-mono text-[11px] tracking-[0.06em] text-sb-danger uppercase">Unexpected error</p>
          <h1 className="m-0 mt-2 font-display text-2xl font-semibold text-sb-text">Something went wrong.</h1>
          <p className="m-0 mt-2 text-sm text-sb-muted">Please try reloading the application.</p>
          <button
            type="button"
            onClick={reset}
            className="mt-6 inline-flex h-11 items-center justify-center bg-sb-brand px-5 font-mono text-xs tracking-[0.06em] text-sb-paper-ink uppercase"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
