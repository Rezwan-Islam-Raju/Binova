import "server-only";
import { backendFetch } from "@/lib/server/backend";
import { toQuery, type ListParams } from "@/lib/search-params";
import type { Page } from "@/types/common";
import type { RoleInfo, User } from "../types";

export function getMyProfile(): Promise<User> {
  return backendFetch<User>("/users/me");
}

export function getUsers(params: ListParams): Promise<Page<User>> {
  const query = toQuery({
    page: params.page,
    per_page: params.per_page,
    search: params.search,
    role: params.filters.role,
    status: params.filters.status,
  });
  return backendFetch<Page<User>>(query ? `/users?${query}` : "/users");
}

export function getAllUsers(): Promise<Page<User>> {
  return backendFetch<Page<User>>("/users?per_page=100");
}

export function getUser(id: number): Promise<User> {
  return backendFetch<User>(`/users/${id}`);
}

export function getRoles(): Promise<RoleInfo[]> {
  return backendFetch<RoleInfo[]>("/roles");
}
