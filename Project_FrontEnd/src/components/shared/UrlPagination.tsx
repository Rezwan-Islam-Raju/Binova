"use client";

import { Pagination } from "@/components/ui";
import { useUrlState } from "@/hooks/useUrlState";
import type { PageMeta } from "@/types/common";

export function UrlPagination({ meta, noun }: { meta: PageMeta; noun: string }) {
  const { set } = useUrlState();

  return (
    <Pagination
      page={meta.page}
      perPage={meta.per_page}
      total={meta.total}
      noun={noun}
      onPage={(nextPage) => set({ page: nextPage > 1 ? nextPage : null }, { resetPage: false })}
    />
  );
}
