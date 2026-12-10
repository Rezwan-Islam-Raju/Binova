import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { backendFetch } from "@/lib/server/backend";
import { ROLE } from "@/lib/constants";
import type { components } from "@/types/api";

export type MeResponse = components["schemas"]["MeResponse"];
export type CurrentUser = components["schemas"]["UserBrief"];
export type CurrentMenu = components["schemas"]["MenuItem"];

export const getMe = cache(async (): Promise<MeResponse> => {
  return backendFetch<MeResponse>("/auth/me");
});

export async function requireMenu(menuName: string): Promise<MeResponse> {
  const me = await getMe();
  if (me.user.role === ROLE.ADMIN) return me;
  const target = menuName.trim().toLowerCase();
  const allowed = me.menus.some((menu) => menu.name.trim().toLowerCase() === target);
  if (!allowed) redirect("/forbidden");
  return me;
}

export async function requireAdmin(): Promise<MeResponse> {
  const me = await getMe();
  if (me.user.role !== ROLE.ADMIN) redirect("/forbidden");
  return me;
}

export function hasMenuAccess(me: MeResponse, menuName: string): boolean {
  if (me.user.role === ROLE.ADMIN) return true;
  const target = menuName.trim().toLowerCase();
  return me.menus.some((menu) => menu.name.trim().toLowerCase() === target);
}
