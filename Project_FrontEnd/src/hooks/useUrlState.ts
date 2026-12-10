"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useRef } from "react";

export function useUrlState() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const latestParamsRef = useRef(searchParams.toString());
  latestParamsRef.current = searchParams.toString();

  const get = useCallback(
    (key: string): string => searchParams.get(key) ?? "",
    [searchParams],
  );

  const set = useCallback(
    (updates: Record<string, string | number | null | undefined>, options?: { resetPage?: boolean; replace?: boolean }) => {
      const next = new URLSearchParams(latestParamsRef.current);
      if (options?.resetPage !== false) {
        next.delete("page");
      }
      for (const [key, value] of Object.entries(updates)) {
        if (value === undefined || value === null || String(value).trim() === "") {
          next.delete(key);
        } else {
          next.set(key, String(value));
        }
      }
      const query = next.toString();
      latestParamsRef.current = query;
      const href = query ? `${pathname}?${query}` : pathname;
      if (options?.replace) {
        router.replace(href, { scroll: false });
      } else {
        router.push(href, { scroll: false });
      }
    },
    [pathname, router],
  );

  const clear = useCallback(
    (keys?: string[]) => {
      if (!keys || keys.length === 0) {
        latestParamsRef.current = "";
        router.push(pathname, { scroll: false });
        return;
      }
      const next = new URLSearchParams(latestParamsRef.current);
      next.delete("page");
      for (const key of keys) next.delete(key);
      const query = next.toString();
      latestParamsRef.current = query;
      router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router],
  );

  return { get, set, clear, searchParams };
}
