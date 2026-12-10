import type { components } from "@/types/api";

export type User = components["schemas"]["UserResponse"];
export type UserCreateInput = components["schemas"]["UserCreate"];
export type UserUpdateInput = components["schemas"]["UserUpdate"];
export type ProfileUpdateInput = components["schemas"]["ProfileUpdate"];
export type ChangePasswordInput = components["schemas"]["ChangePasswordRequest"];
export type RoleInfo = components["schemas"]["RoleInfo"];
export type UserRole = "admin" | "manager" | "salesman";
export type UserStatus = "active" | "inactive";
