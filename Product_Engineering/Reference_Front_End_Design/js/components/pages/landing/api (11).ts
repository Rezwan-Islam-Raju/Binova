import { apiRequest } from '@/lib/api-client';
import type { ContactMessageResult, ContactPayload } from './types';

export function sendContactMessage(payload: ContactPayload) {
    return apiRequest<ContactMessageResult>('/contact', {
        method: 'POST',
        silent: true,
        body: {
            name: payload.name.trim(),
            email: payload.email.trim().toLowerCase(),
            topic: payload.topic,
            message: payload.message.trim(),
            website: payload.website,
        },
    });
}
