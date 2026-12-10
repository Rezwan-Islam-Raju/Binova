"use client";

import { ErrorState } from "@/components/ui";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-xl py-8">
      <ErrorState
        message={error.message || "We could not load this page. Please try again."}
        onRetry={reset}
      />
    </div>
  );
}
