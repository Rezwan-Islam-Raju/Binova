import { api } from "@/lib/client/api-client";
import type {
  ChangePasswordInput,
  ProfileUpdateInput,
  User,
  UserCreateInput,
  UserStatus,
  UserUpdateInput,
} from "./types";

export function updateProfile(input: ProfileUpdateInput): Promise<User> {
  return api.patch<User>("/api/users/me", input);
}

export function changePassword(input: ChangePasswordInput): Promise<{ message: string }> {
  return api.post<{ message: string }>("/api/users/me/change-password", input);
}

export function createUser(input: UserCreateInput): Promise<User> {
  return api.post<User>("/api/users", input);
}

export function updateUser(id: number, input: UserUpdateInput): Promise<User> {
  return api.patch<User>(`/api/users/${id}`, input);
}

export function setUserStatus(id: number, status: UserStatus): Promise<User> {
  return api.patch<User>(`/api/users/${id}/status`, { status });
}

export function deleteUser(id: number): Promise<void> {
  return api.del(`/api/users/${id}`);
}
