export const SESSION_COOKIE = "sb_session";
export const RESET_COOKIE = "sb_reset";

export function safeNextPath(raw?: string | null): string {
  if (!raw) return "/dashboard";
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/api")) {
    return "/dashboard";
  }
  return trimmed;
}
