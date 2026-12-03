import type { RegisterStartPayload } from './types';

export function validateRegisterStart(
  data: RegisterStartPayload,
): string | null {
  if (!data.name.trim()) {
    return 'Full name is required.';
  }

  if (!data.email.trim()) {
    return 'Email is required.';
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
    return 'Enter a valid email address.';
  }

  return null;
}
