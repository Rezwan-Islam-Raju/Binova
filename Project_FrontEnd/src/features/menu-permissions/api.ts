import { api } from "@/lib/client/api-client";
import type { UserMenusResponse } from "./types";

export function updateUserMenus(userId: number, menuIds: number[]): Promise<UserMenusResponse> {
  return api.put<UserMenusResponse>(`/api/users/${userId}/menus`, { menu_ids: menuIds });
}
