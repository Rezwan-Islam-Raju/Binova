import type { components } from "@/types/api";

export type UserBrief = components["schemas"]["UserBrief"];
export type LoginInput = components["schemas"]["LoginRequest"];
export type RegisterInput = components["schemas"]["RegisterRequest"];
export type ForgotPasswordInput = components["schemas"]["ForgotPasswordRequest"];
export type VerifyOtpInput = components["schemas"]["VerifyOtpRequest"];
export type ResetPasswordBody = { new_password: string };
