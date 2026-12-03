import type { ForgotPasswordPayload } from './types';

export function validateForgotPassword(
  data: ForgotPasswordPayload,
): string | null {
  if (!data.email.trim()) {
    return 'Email is required.';
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
    return 'Enter a valid email address.';
  }

  return null;
}
