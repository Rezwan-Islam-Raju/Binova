import { api } from "@/lib/client/api-client";
import type {
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordBody,
  UserBrief,
  VerifyOtpInput,
} from "./types";

export function login(input: LoginInput): Promise<{ user: UserBrief }> {
  return api.post<{ user: UserBrief }>("/api/auth/login", input);
}

export function register(input: RegisterInput): Promise<{ user: UserBrief }> {
  return api.post<{ user: UserBrief }>("/api/auth/register", input);
}

export function logout(): Promise<{ message: string }> {
  return api.post<{ message: string }>("/api/auth/logout");
}

export function forgotPassword(input: ForgotPasswordInput): Promise<{ message: string }> {
  return api.post<{ message: string }>("/api/auth/forgot-password", input);
}

export function verifyOtp(input: VerifyOtpInput): Promise<{ expires_in: number }> {
  return api.post<{ expires_in: number }>("/api/auth/verify-otp", input);
}

export function resetPassword(input: ResetPasswordBody): Promise<{ message: string }> {
  return api.post<{ message: string }>("/api/auth/reset-password", input);
}
