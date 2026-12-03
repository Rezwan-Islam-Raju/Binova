import type { ResetPasswordPayload } from './types';

export function validateResetPassword(
  data: ResetPasswordPayload,
): string | null {
  if (!data.password) {
    return 'Password is required.';
  }

  if (data.password.length < 8) {
    return 'Password must be at least 8 characters.';
  }

  if (data.password !== data.password_confirmation) {
    return 'Password confirmation does not match.';
  }

  return null;
}
