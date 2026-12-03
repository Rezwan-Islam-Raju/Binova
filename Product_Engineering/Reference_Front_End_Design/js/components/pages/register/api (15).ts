import { apiRequest } from '@/lib/api-client';
import type { RegisterStartPayload, RegisterStartResult } from './types';

export function startRegistration(payload: RegisterStartPayload) {
    return apiRequest<RegisterStartResult>('/auth/register/start', {
        method: 'POST',
        silent: true,
        body: {
            name: payload.name.trim(),
            email: payload.email.trim().toLowerCase(),
        },
    });
}
