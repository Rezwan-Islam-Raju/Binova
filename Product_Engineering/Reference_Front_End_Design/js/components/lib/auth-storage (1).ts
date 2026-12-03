const TOKEN_KEY = "easyhire_token";
const USER_KEY = "easyhire_user";

export type AuthUser = {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  avatar?: string | null;
  [key: string]: unknown;
};

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getStoredUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function setStoredUser(user: AuthUser) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("easyhire-user-updated"));
  }
}
