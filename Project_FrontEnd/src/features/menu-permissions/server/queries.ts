import "server-only";
import { backendFetch } from "@/lib/server/backend";
import type { MenuNode, RoleDefaultMenusResponse, UserMenusResponse } from "../types";

export function getMenuTree(): Promise<MenuNode[]> {
  return backendFetch<MenuNode[]>("/menus");
}

export function getUserMenus(userId: number): Promise<UserMenusResponse> {
  return backendFetch<UserMenusResponse>(`/users/${userId}/menus`);
}

export function getRoleDefaultMenus(role: "admin" | "manager" | "salesman"): Promise<RoleDefaultMenusResponse> {
  return backendFetch<RoleDefaultMenusResponse>(`/role-default-menus/${role}`);
}
