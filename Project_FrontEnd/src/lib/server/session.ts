import "server-only";
import { cookies } from "next/headers";
import { getServerEnv } from "@/lib/server/env";
import { RESET_COOKIE, SESSION_COOKIE } from "@/lib/session-cookie";

export { RESET_COOKIE, SESSION_COOKIE };

export async function getToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

export async function setSession(token: string, maxAge: number): Promise<void> {
  const { sessionCookieSecure } = getServerEnv();
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: sessionCookieSecure,
    sameSite: "lax",
    path: "/",
    maxAge,
  });
}

export async function clearSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function getResetToken(): Promise<string | undefined> {
  return (await cookies()).get(RESET_COOKIE)?.value;
}

export async function setResetToken(token: string, maxAge: number): Promise<void> {
  const { sessionCookieSecure } = getServerEnv();
  (await cookies()).set(RESET_COOKIE, token, {
    httpOnly: true,
    secure: sessionCookieSecure,
    sameSite: "lax",
    path: "/api/auth/reset-password",
    maxAge,
  });
}

export async function clearResetToken(): Promise<void> {
  (await cookies()).set(RESET_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/api/auth/reset-password",
    maxAge: 0,
  });
}

// Aliases matching any existing unit test imports if needed
export const getSessionToken = getToken;
export const setSessionToken = setSession;
export const clearSessionToken = clearSession;
