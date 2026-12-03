export type Company = {
  id: number;
  name: string;
  slug: string;
  website?: string | null;
  linkedin?: string | null;
  facebook?: string | null;
  description?: string | null;
  industry?: string | null;
  size?: string | null;
  address?: string | null;
  timezone?: string | null;
  logo?: string | null;
  [key: string]: unknown;
};

const COMPANY_KEY = "easyhire_company";

export function getStoredCompany(): Company | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(COMPANY_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Company;
  } catch {
    return null;
  }
}

export function setStoredCompany(company: Company | null) {
  if (company) {
    localStorage.setItem(COMPANY_KEY, JSON.stringify(company));
  } else {
    localStorage.removeItem(COMPANY_KEY);
  }
}

export function clearStoredCompany() {
  localStorage.removeItem(COMPANY_KEY);
}
