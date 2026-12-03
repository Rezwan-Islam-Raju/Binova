import type { ContactPayload } from './types';

export function validateContact(data: ContactPayload): string | null {
  if (!data.name.trim()) {
    return 'Name is required.';
  }

  if (!data.email.trim()) {
    return 'Email is required.';
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
    return 'Enter a valid email address.';
  }

  if (!data.topic) {
    return 'Please choose a topic.';
  }

  if (!data.message.trim()) {
    return 'Message is required.';
  }

  if (data.message.trim().length > 5000) {
    return 'Message must be 5000 characters or fewer.';
  }

  return null;
}
