import { useMemo } from "react";
import { usePage } from "@inertiajs/react";
import { usePathname } from "@/config/usePathname";

export function useParams<
  T extends Record<string, string> = Record<string, string>,
>(): T {
  const pathname = usePathname();
  const { props } = usePage();

  return useMemo(() => {
    const fromProps: Record<string, string> = {};
    for (const key of ["id", "slug", "token"] as const) {
      const value = (props as Record<string, unknown>)[key];
      if (value !== undefined && value !== null) {
        fromProps[key] = String(value);
      }
    }

    const parts = pathname.split("/").filter(Boolean);
    const fromUrl: Record<string, string> = {};

    if (
      parts[0] === "jobs" &&
      parts[1] &&
      parts[1] !== "new" &&
      parts[1] !== "create"
    ) {
      fromUrl.id = parts[1];
    }
    if (parts[0] === "applications" && parts[1]) {
      fromUrl.id = parts[1];
    }
    if ((parts[0] === "careers" || parts[0] === "c") && parts[1]) {
      fromUrl.slug = parts[1];
    }
    if (parts[0] === "reset-password" && parts[1]) {
      fromUrl.token = parts[1];
    }

    return { ...fromUrl, ...fromProps } as T;
  }, [pathname, props]);
}
