import { usePage } from "@inertiajs/react";

export function usePathname(): string {
  const { url } = usePage();
  return url.split("?")[0] ?? "/";
}
