import type { ReactNode } from "react";
import { Card } from "@/components/ui";
import type { PageMeta } from "@/types/common";
import { UrlPagination } from "./UrlPagination";

export function ListLayout({
  toolbar,
  tabs,
  summary,
  isEmpty,
  emptyState,
  meta,
  noun,
  children,
}: {
  toolbar?: ReactNode;
  tabs?: ReactNode;
  summary?: ReactNode;
  isEmpty: boolean;
  emptyState: ReactNode;
  meta?: PageMeta;
  noun?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-4">
      {tabs ? <div className="border-b border-sb-border">{tabs}</div> : null}
      {toolbar ? <div className="flex flex-wrap items-center justify-between gap-3">{toolbar}</div> : null}
      {summary}

      {isEmpty ? (
        emptyState
      ) : (
        <Card>
          {children}
          {meta && noun ? <UrlPagination meta={meta} noun={noun} /> : null}
        </Card>
      )}
    </div>
  );
}
