import type { LoginPayload } from './types';

export function validateLogin(data: LoginPayload): string | null {
  if (!data.email.trim()) {
    return 'Email is required.';
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
    return 'Enter a valid email address.';
  }

  if (!data.password) {
    return 'Password is required.';
  }

  return null;
}
