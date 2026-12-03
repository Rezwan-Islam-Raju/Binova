import { useMemo } from "react";
import { usePage } from "@inertiajs/react";

export function useSearchParams(): URLSearchParams {
  const { url } = usePage();

  return useMemo(() => {
    const query = url.includes("?") ? url.slice(url.indexOf("?") + 1) : "";
    return new URLSearchParams(query);
  }, [url]);
}
