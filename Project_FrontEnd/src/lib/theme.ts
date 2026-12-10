export const THEME_COOKIE = "sb-theme";
export type ThemeMode = "dark" | "light";

export function parseTheme(value?: string | null): ThemeMode {
  return value === "light" ? "light" : "dark";
}
