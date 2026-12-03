import type { CompanyForm, CompanyFormErrors } from './types';

export const DESCRIPTION_MAX = 5000;

const LOGO_MAX_BYTES = 2 * 1024 * 1024;
const LOGO_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function normalizeUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed || /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function linkError(value: string, label: string, domain?: string): string | undefined {
  if (!value.trim()) return undefined;
  try {
    const url = new URL(normalizeUrl(value));
    if (!/^https?:$/.test(url.protocol) || !url.hostname.includes('.')) {
      return `Enter a valid ${label}.`;
    }
    if (domain && !url.hostname.endsWith(domain)) {
      return `Enter a ${label} on ${domain}.`;
    }
    return undefined;
  } catch {
    return `Enter a valid ${label}.`;
  }
}

export function validateLogo(file: File): string | null {
  if (!LOGO_TYPES.includes(file.type)) return 'Logo must be a JPG, PNG, GIF or WebP image.';
  if (file.size > LOGO_MAX_BYTES) return 'Logo must be 2 MB or smaller.';
  return null;
}

export function validateCompany(form: CompanyForm, hasCompany: boolean): CompanyFormErrors {
  const name = form.name.trim();
  const slug = form.slug.trim();
  const errors: CompanyFormErrors = {
    name: !name
      ? 'Company name is required.'
      : name.length > 255
        ? 'Company name must be 255 characters or fewer.'
        : undefined,
    description:
      form.description.length > DESCRIPTION_MAX
        ? `Description must be ${DESCRIPTION_MAX} characters or fewer.`
        : undefined,
    website: linkError(form.website, 'website address'),
    linkedin: linkError(form.linkedin, 'LinkedIn URL', 'linkedin.com'),
    facebook: linkError(form.facebook, 'Facebook URL', 'facebook.com'),
    slug: !hasCompany
      ? undefined
      : slug.length < 3 || slug.length > 60
        ? 'Careers page URL must be 3–60 characters.'
        : !SLUG_PATTERN.test(slug)
          ? 'Use lowercase letters, numbers and single hyphens only.'
          : undefined,
  };

  return Object.fromEntries(
    Object.entries(errors).filter(([, message]) => message),
  ) as CompanyFormErrors;
}
