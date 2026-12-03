
export function companyLogoUrl(logo?: string | null) {
  if (!logo) return null;
  if (/^(https?:|blob:|data:)/i.test(logo)) return logo;

  return logo.startsWith("/") ? logo : `/${logo}`;
}
