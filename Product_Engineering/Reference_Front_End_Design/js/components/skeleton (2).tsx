import { Skeleton } from "@/components/ui";
import { cn } from "@/lib/utils";

type SkeletonTone = "dark" | "light";

function SkeletonCircle({
  className = "h-9 w-9",
  tone = "dark",
}: {
  className?: string;
  tone?: SkeletonTone;
}) {
  return <Skeleton tone={tone} className={`rounded-full ${className}`} />;
}

function SkeletonText({
  className = "h-3.5 w-28",
  tone = "dark",
}: {
  className?: string;
  tone?: SkeletonTone;
}) {
  return <Skeleton tone={tone} className={`rounded-md ${className}`} />;
}

export function DashboardSkeleton() {
  return (
    <div aria-busy="true" className="space-y-6">
      <div className="border border-hj-border bg-hj-card">
        <div className="space-y-2 border-b border-hj-border px-5 py-4">
          <SkeletonText tone="dark" className="h-5 w-48" />
          <SkeletonText tone="dark" className="h-3 w-28" />
        </div>
        <div className="grid gap-3 p-4 sm:p-5 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} tone="dark" className="h-[68px] w-full rounded-none" />
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="space-y-3 border border-hj-border bg-hj-card px-5 py-4">
            <SkeletonText tone="dark" className="h-3 w-24" />
            <SkeletonText tone="dark" className="h-7 w-12" />
            <SkeletonText tone="dark" className="h-3 w-28" />
          </div>
        ))}
      </div>
      <div className="space-y-3 border border-hj-border bg-hj-card p-5">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} tone="dark" className="h-14 w-full rounded-none" />
        ))}
      </div>
    </div>
  );
}

export function JobsListSkeleton({
  includeFilters = false,
}: {
  includeFilters?: boolean;
}) {
  return (
    <div aria-busy="true">
      {includeFilters && (
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton
                key={i}
                className={`h-9 rounded-none ${i === 0 ? "w-14" : "w-[72px]"}`}
              />
            ))}
          </div>
          <div className="flex w-full gap-2 lg:w-auto">
            <Skeleton className="h-10 w-full rounded-none lg:w-[260px]" />
            <Skeleton className="h-10 w-[76px] shrink-0 rounded-none" />
          </div>
        </div>
      )}

      <div className="rounded-none border border-hj-border bg-hj-card">
        <div className="flex items-center justify-between px-6 pt-5 pb-3">
          <SkeletonText className="h-5 w-32" />
          <SkeletonText className="h-3.5 w-16" />
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[860px]">
            <div className="flex gap-4 px-6 py-3">
              <SkeletonText className="h-3 w-14" />
              <SkeletonText className="h-3 w-14" />
              <SkeletonText className="h-3 w-12" />
              <SkeletonText className="h-3 w-16" />
              <SkeletonText className="h-3 w-20" />
              <SkeletonText className="h-3 w-16" />
              <SkeletonText className="ml-auto h-3 w-16" />
            </div>

            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="flex items-center gap-4 border-t border-hj-border-soft px-6 py-3.5"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <SkeletonText className="h-3.5 w-48" />
                  <SkeletonText className="h-3 w-36" />
                </div>
                <Skeleton className="h-6 w-20 shrink-0 rounded-none" />
                <SkeletonText className="hidden h-3.5 w-20 shrink-0 sm:block" />
                <SkeletonText className="hidden h-3.5 w-24 shrink-0 md:block" />
                <SkeletonText className="hidden h-3.5 w-10 shrink-0 lg:block" />
                <SkeletonText className="hidden h-3.5 w-20 shrink-0 xl:block" />
                <div className="ml-auto flex shrink-0">
                  <Skeleton className="h-8 w-8 rounded-none" />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-hj-border-soft px-6 py-4">
          <SkeletonText className="h-3.5 w-16" />
          <SkeletonText className="h-3.5 w-24" />
          <SkeletonText className="h-3.5 w-16" />
        </div>
      </div>
    </div>
  );
}

export function JobDetailSkeleton() {
  return (
    <div aria-busy="true" className="space-y-4">
      <section className="rounded-none border border-hj-border bg-hj-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-3">
            <Skeleton className="h-6 w-20 rounded-none" />
            <SkeletonText className="h-6 w-64" />
            <SkeletonText className="h-3.5 w-48" />
          </div>
          <div className="space-y-2 text-right">
            <SkeletonText className="ml-auto h-3.5 w-28" />
            <SkeletonText className="ml-auto h-3.5 w-32" />
            <SkeletonText className="ml-auto h-3.5 w-24" />
          </div>
        </div>
        <SkeletonText className="mt-5 h-4 w-52" />
      </section>

      {Array.from({ length: 4 }).map((_, i) => (
        <section
          key={i}
          className="rounded-none border border-hj-border bg-hj-card p-6"
        >
          <SkeletonText className="h-4 w-28" />
          <div className="mt-4 space-y-2">
            <SkeletonText className="h-3.5 w-full" />
            <SkeletonText className="h-3.5 w-[92%]" />
            <SkeletonText className="h-3.5 w-[85%]" />
            <SkeletonText className="h-3.5 w-[70%]" />
          </div>
        </section>
      ))}

      <section className="rounded-none border border-hj-border bg-hj-card p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <SkeletonText className="h-4 w-40" />
          <SkeletonText className="h-3.5 w-16" />
        </div>
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="rounded-none border border-hj-border bg-hj-elevated px-4 py-3"
            >
              <SkeletonText className="h-3.5 w-[70%]" />
              <SkeletonText className="mt-2 h-3 w-40" />
            </div>
          ))}
        </div>
      </section>

      <div className="flex items-center justify-between">
        <SkeletonText className="h-3.5 w-28" />
        <Skeleton className="h-10 w-28 rounded-none" />
      </div>
    </div>
  );
}

export function JobFormSkeleton() {
  return (
    <div aria-busy="true" className="space-y-4">
      <section className="rounded-none border border-hj-border bg-hj-card p-6">
        <SkeletonText className="h-5 w-36" />
        <SkeletonText className="mt-2 h-3 w-48" />
        <div className="mt-5 space-y-4">
          <div>
            <SkeletonText className="mb-2 h-3 w-16" />
            <Skeleton className="h-11 w-full rounded-none" />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i}>
                <SkeletonText className="mb-2 h-3 w-20" />
                <Skeleton className="h-11 w-full rounded-none" />
              </div>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i}>
                <SkeletonText className="mb-2 h-3 w-24" />
                <Skeleton className="h-11 w-full rounded-none" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-none border border-hj-border bg-hj-card p-6">
        <SkeletonText className="h-5 w-28" />
        <SkeletonText className="mt-2 h-3 w-40" />
        <div className="mt-5 space-y-4">
          <Skeleton className="h-28 w-full rounded-none" />
          <Skeleton className="h-24 w-full rounded-none" />
          <Skeleton className="h-24 w-full rounded-none" />
        </div>
      </section>

      <section className="rounded-none border border-hj-border bg-hj-card p-6">
        <div className="flex items-center justify-between">
          <div>
            <SkeletonText className="h-5 w-44" />
            <SkeletonText className="mt-2 h-3 w-56" />
          </div>
          <Skeleton className="h-9 w-28 rounded-none" />
        </div>
        <div className="mt-5 space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="rounded-none border border-hj-border bg-hj-elevated p-4 space-y-3"
            >
              <Skeleton className="h-11 w-full rounded-none" />
              <div className="grid gap-3 sm:grid-cols-2">
                <Skeleton className="h-11 w-full rounded-none" />
                <Skeleton className="h-11 w-full rounded-none" />
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="flex justify-end gap-2.5">
        <Skeleton className="h-11 w-24 rounded-none" />
        <Skeleton className="h-11 w-32 rounded-none" />
      </div>
    </div>
  );
}

export function ApplicationsListSkeleton() {
  return (
    <div
      aria-busy="true"
      className="rounded-none border border-hj-border bg-hj-card"
    >
      <div className="flex items-center justify-between px-6 pt-5 pb-3">
        <SkeletonText className="h-5 w-28" />
        <SkeletonText className="h-3.5 w-16" />
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[920px]">
          <div className="flex gap-4 px-6 py-3">
            <SkeletonText className="h-3 w-20" />
            <SkeletonText className="h-3 w-12" />
            <SkeletonText className="h-3 w-24" />
            <SkeletonText className="h-3 w-14" />
            <SkeletonText className="h-3 w-16" />
            <SkeletonText className="ml-auto h-3 w-16" />
          </div>

          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-4 border-t border-hj-border-soft px-6 py-3.5"
            >
              <SkeletonCircle className="h-8 w-8 shrink-0" />
              <div className="min-w-0 flex-1 space-y-2">
                <SkeletonText className="h-3.5 w-36" />
                <SkeletonText className="h-3 w-44" />
              </div>
              <SkeletonText className="hidden h-3.5 w-32 shrink-0 sm:block" />
              <div className="w-[160px] shrink-0 space-y-2">
                <SkeletonText className="h-3 w-28" />
                <div className="flex items-center gap-2">
                  <Skeleton className="h-1.5 flex-1" />
                  <SkeletonText className="h-3 w-8" />
                </div>
              </div>
              <Skeleton className="h-6 w-20 shrink-0" />
              <SkeletonText className="hidden h-3.5 w-28 shrink-0 md:block" />
              <div className="ml-auto flex shrink-0 gap-2">
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-8 w-14" />
                <Skeleton className="h-8 w-14" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-hj-border-soft px-6 py-4">
        <SkeletonText className="h-3.5 w-16" />
        <SkeletonText className="h-3.5 w-24" />
        <SkeletonText className="h-3.5 w-16" />
      </div>
    </div>
  );
}

export function ApplicationDetailSkeleton() {
  return (
    <div
      aria-busy="true"
      className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]"
    >
      <div className="space-y-4">
        <section className="rounded-none border border-hj-border bg-hj-card p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <SkeletonCircle className="h-14 w-14" />
              <div className="space-y-2">
                <SkeletonText className="h-6 w-44" />
                <SkeletonText className="h-3.5 w-52" />
                <SkeletonText className="h-3 w-32" />
              </div>
            </div>
            <div className="space-y-2">
              <SkeletonText className="h-3.5 w-36" />
              <SkeletonText className="h-3.5 w-40" />
            </div>
          </div>
          <div className="mt-5 border-t border-hj-border-soft pt-5 space-y-2">
            <SkeletonText className="h-3.5 w-28" />
            <SkeletonText className="h-3 w-full" />
            <SkeletonText className="h-3 w-[90%]" />
            <SkeletonText className="h-3 w-[70%]" />
          </div>
        </section>

        <section className="rounded-none border border-hj-border bg-hj-card p-6">
          <SkeletonText className="h-4 w-36" />
          <div className="mt-4 space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="border border-hj-border bg-hj-elevated px-4 py-3 space-y-2"
              >
                <SkeletonText className="h-3 w-48" />
                <SkeletonText className="h-3.5 w-64" />
              </div>
            ))}
          </div>
        </section>

        <InterviewsPanelSkeleton />

        <section className="rounded-none border border-hj-border bg-hj-card p-6">
          <SkeletonText className="h-4 w-32" />
          <SkeletonText className="mt-2 h-3 w-64" />
          <Skeleton className="mt-4 h-24 w-full" />
          <div className="mt-3 flex justify-end">
            <Skeleton className="h-10 w-24" />
          </div>
          <div className="mt-5 space-y-3 border-t border-hj-border-soft pt-5">
            {Array.from({ length: 2 }).map((_, i) => (
              <div
                key={i}
                className="border border-hj-border bg-hj-elevated px-4 py-3 space-y-2"
              >
                <SkeletonText className="h-3.5 w-full" />
                <SkeletonText className="h-3 w-40" />
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-none border border-hj-border bg-hj-card p-6">
          <SkeletonText className="h-4 w-32" />
          <div className="mt-4 space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="flex items-start justify-between gap-3 border-t border-hj-border-soft pt-3 first:border-t-0 first:pt-0"
              >
                <div className="space-y-2">
                  <Skeleton className="h-6 w-20" />
                  <SkeletonText className="h-3 w-48" />
                </div>
                <SkeletonText className="h-3 w-28" />
              </div>
            ))}
          </div>
        </section>
      </div>

      <aside className="space-y-4">
        <div className="rounded-none border border-hj-border bg-hj-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <SkeletonText className="h-3.5 w-20" />
            <Skeleton className="h-6 w-20" />
          </div>
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-7 w-[72px]" />
            ))}
          </div>
        </div>

        <div className="rounded-none border border-hj-border bg-hj-card p-5">
          <SkeletonText className="h-3.5 w-28" />
          <div className="mt-3 space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        </div>

        <div className="rounded-none border border-hj-border bg-hj-card p-5">
          <SkeletonText className="h-3.5 w-20" />
          <div className="mt-3 space-y-2">
            <SkeletonText className="h-3.5 w-36" />
            <SkeletonText className="h-3.5 w-28" />
            <SkeletonText className="h-3.5 w-24" />
          </div>
        </div>
      </aside>
    </div>
  );
}

export function InterviewsListSkeleton() {
  return (
    <div aria-busy="true" className="space-y-3">
      {Array.from({ length: 2 }).map((_, i) => (
        <div
          key={i}
          className="border border-hj-border bg-hj-elevated px-4 py-4 space-y-3"
        >
          <div className="flex items-center gap-2">
            <Skeleton className="h-6 w-20" />
            <SkeletonText className="h-3 w-16" />
          </div>
          <SkeletonText className="h-3.5 w-48" />
          <SkeletonText className="h-3 w-40" />
          <div className="flex gap-2">
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-8 w-16" />
          </div>
        </div>
      ))}
    </div>
  );
}

function InterviewsPanelSkeleton() {
  return (
    <section
      aria-busy="true"
      className="rounded-none border border-hj-border bg-hj-card p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <SkeletonText className="h-4 w-28" />
          <SkeletonText className="mt-2 h-3 w-64" />
        </div>
        <Skeleton className="h-10 w-36" />
      </div>
      <div className="mt-5">
        <InterviewsListSkeleton />
      </div>
    </section>
  );
}

export function CompanySettingsSkeleton() {
  return (
    <div aria-busy="true" className="space-y-4">
      <section className="rounded-none border border-hj-border bg-hj-card p-6">
        <SkeletonText className="h-5 w-40" />
        <SkeletonText className="mt-2 h-3 w-72" />
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <Skeleton className="h-16 w-16" />
          <div className="space-y-2">
            <SkeletonText className="h-3.5 w-36" />
            <SkeletonText className="h-3 w-24" />
            <SkeletonText className="h-3 w-28" />
          </div>
        </div>
        <div className="mt-5 space-y-4">
          <div>
            <SkeletonText className="mb-2 h-3 w-16" />
            <Skeleton className="h-11 w-full" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i}>
                <SkeletonText className="mb-2 h-3 w-20" />
                <Skeleton className="h-11 w-full" />
              </div>
            ))}
          </div>
          <div>
            <SkeletonText className="mb-2 h-3 w-24" />
            <Skeleton className="h-28 w-full" />
          </div>
        </div>
      </section>

      <section className="rounded-none border border-hj-border bg-hj-card p-6">
        <SkeletonText className="h-5 w-36" />
        <SkeletonText className="mt-2 h-3 w-56" />
        <div className="mt-5 flex items-center justify-between gap-3">
          <div className="space-y-2">
            <SkeletonText className="h-3.5 w-28" />
            <SkeletonText className="h-3 w-48" />
          </div>
          <Skeleton className="h-10 w-36" />
        </div>
      </section>

      <div className="flex justify-end gap-2.5">
        <Skeleton className="h-10 w-24" />
        <Skeleton className="h-10 w-28" />
      </div>
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div aria-busy="true" className="grid max-w-6xl gap-6 xl:grid-cols-[minmax(0,1fr)_26rem] xl:items-start">
      {[4, 3].map((fields, card) => (
        <div key={card} className="border border-hj-border bg-hj-card p-4 @container sm:p-6">
          <SkeletonText className="h-5 w-40" />
          <SkeletonText className="mt-2 h-3 w-64 max-w-full" />
          {card === 0 && (
            <div className="mt-5 flex items-center gap-4">
              <SkeletonCircle className="size-16" />
              <Skeleton className="h-11 w-32" />
            </div>
          )}
          <div className="mt-5 grid gap-4 @md:grid-cols-2">
            {Array.from({ length: fields }).map((_, i) => (
              <div key={i}>
                <SkeletonText className="mb-2 h-3 w-20" />
                <Skeleton className="h-11 w-full" />
              </div>
            ))}
          </div>
          <div className="mt-6 flex justify-end">
            <Skeleton className="h-11 w-36" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MailSettingsSkeleton() {
  return (
    <div aria-busy="true" className="space-y-4">
      <section className="rounded-none border border-hj-border bg-hj-card p-6">
        <SkeletonText className="h-5 w-44" />
        <SkeletonText className="mt-2 h-3 w-64" />
        <div className="mt-5 space-y-4">
          <div>
            <SkeletonText className="mb-2 h-3 w-28" />
            <Skeleton className="h-11 w-full" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i}>
                <SkeletonText className="mb-2 h-3 w-20" />
                <Skeleton className="h-11 w-full" />
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <Skeleton className="h-10 w-32" />
          </div>
        </div>
      </section>
    </div>
  );
}

export function MailTemplatesSkeleton() {
  return (
    <section aria-busy="true" className="border border-hj-border bg-hj-card p-4 sm:p-6">
      <SkeletonText className="h-5 w-36" />
      <SkeletonText className="mt-2 h-3 w-24" />
      <div className="mt-4 grid gap-3 sm:mt-5 md:grid-cols-2 2xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-start gap-4 border border-hj-border p-4">
            <div className="flex-1 space-y-2">
              <SkeletonText className="h-4 w-36" />
              <SkeletonText className="h-3 w-full max-w-64" />
            </div>
            <SkeletonText className="h-3 w-12" />
          </div>
        ))}
      </div>
    </section>
  );
}

export function BillingSkeleton() {
  return (
    <div aria-busy="true" className="space-y-4">
      <section className="rounded-none border border-hj-border bg-hj-card p-6">
        <SkeletonText className="h-5 w-32" />
        <SkeletonText className="mt-2 h-3 w-56" />
        <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-6 w-20" />
            <SkeletonText className="h-6 w-40" />
            <SkeletonText className="h-3.5 w-36" />
            <SkeletonText className="h-3 w-48" />
          </div>
          <SkeletonText className="h-3.5 w-28" />
        </div>
      </section>

      <section className="rounded-none border border-hj-border bg-hj-card p-6">
        <SkeletonText className="h-5 w-36" />
        <SkeletonText className="mt-2 h-3 w-72" />
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="border border-hj-border bg-hj-elevated p-5"
            >
              <SkeletonText className="h-4 w-24" />
              <SkeletonText className="mt-3 h-7 w-28" />
              <SkeletonText className="mt-2 h-3 w-20" />
              <div className="mt-4 space-y-2">
                <SkeletonText className="h-3 w-full" />
                <SkeletonText className="h-3 w-[90%]" />
                <SkeletonText className="h-3 w-[75%]" />
              </div>
              <Skeleton className="mt-5 h-10 w-full" />
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-none border border-hj-border bg-hj-card p-6">
        <SkeletonText className="h-5 w-36" />
        <div className="mt-5 overflow-hidden border border-hj-border">
          <div className="flex gap-4 bg-hj-elevated px-4 py-3">
            <SkeletonText className="h-3 w-16" />
            <SkeletonText className="h-3 w-16" />
            <SkeletonText className="h-3 w-24" />
            <SkeletonText className="h-3 w-14" />
            <SkeletonText className="h-3 w-14" />
          </div>
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-4 border-t border-hj-border-soft px-4 py-3.5"
            >
              <SkeletonText className="h-3.5 w-20" />
              <SkeletonText className="h-3.5 w-16" />
              <SkeletonText className="h-3 w-28" />
              <Skeleton className="h-6 w-20" />
              <SkeletonText className="h-3.5 w-28" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function CareersListSkeleton({ className }: { className?: string }) {
  return (
    <div aria-busy="true" className={cn('grid gap-3', className)}>
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="rounded-none border border-hj-border bg-hj-card px-5 py-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-2">
              <SkeletonText className="h-5 w-56" />
              <SkeletonText className="h-3.5 w-48" />
              <SkeletonText className="h-3 w-40" />
            </div>
            <Skeleton className="h-8 w-16 rounded-none" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function PublicJobDetailSkeleton() {
  return (
    <div
      aria-busy="true"
      className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_clamp(22rem,30vw,26rem)] lg:gap-12"
    >
      <article>
        <SkeletonText className="h-3.5 w-24" />
        <SkeletonText className="mt-4 h-9 w-[80%]" />
        <div className="mt-4 flex items-center gap-3">
          <Skeleton className="h-10 w-10 rounded-none" />
          <SkeletonText className="h-4 w-36" />
        </div>
        <SkeletonText className="mt-3 h-3.5 w-64" />
        <SkeletonText className="mt-2 h-3 w-40" />

        <div className="mt-8 space-y-3">
          <SkeletonText className="h-4 w-32" />
          <SkeletonText className="h-3.5 w-full" />
          <SkeletonText className="h-3.5 w-[92%]" />
          <SkeletonText className="h-3.5 w-[85%]" />
          <SkeletonText className="h-3.5 w-[70%]" />
        </div>

        <div className="mt-8 space-y-3">
          <SkeletonText className="h-4 w-28" />
          <SkeletonText className="h-3.5 w-full" />
          <SkeletonText className="h-3.5 w-[88%]" />
        </div>
      </article>

      <aside>
        <div className="rounded-none border border-hj-border bg-hj-card p-5 shadow-[var(--hj-menu-shadow)]">
          <SkeletonText className="h-5 w-40" />
          <SkeletonText className="mt-2 h-3 w-56" />
          <div className="mt-5 space-y-3.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i}>
                <SkeletonText className="mb-1.5 h-3 w-20" />
                <Skeleton className="h-11 w-full rounded-none" />
              </div>
            ))}
            <Skeleton className="h-24 w-full rounded-none" />
            <Skeleton className="h-11 w-full rounded-none" />
          </div>
        </div>
      </aside>
    </div>
  );
}

export function PublicCompanySkeleton() {
  return (
    <div aria-busy="true">
      <section className="mb-10">
        <div className="flex flex-wrap items-start gap-4">
          <Skeleton className="h-16 w-16 rounded-none" />
          <div className="min-w-0 flex-1 space-y-2">
            <SkeletonText className="h-8 w-56" />
            <SkeletonText className="h-3.5 w-64" />
            <SkeletonText className="h-3 w-40" />
          </div>
        </div>
        <div className="mt-6 max-w-3xl space-y-2">
          <SkeletonText className="h-3.5 w-full" />
          <SkeletonText className="h-3.5 w-[90%]" />
          <SkeletonText className="h-3.5 w-[75%]" />
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <div className="space-y-2">
            <SkeletonText className="h-5 w-28" />
            <SkeletonText className="h-3 w-36" />
          </div>
          <SkeletonText className="h-3.5 w-16" />
        </div>
        <CareersListSkeleton />
      </section>
    </div>
  );
}
