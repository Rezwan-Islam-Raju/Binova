import { apiRequest } from '@/lib/api-client';
import type { RegisterCompletePayload, RegisterCompleteResult } from './types';

export function completeRegistration(payload: RegisterCompletePayload) {
    return apiRequest<RegisterCompleteResult>('/auth/register/complete', {
        method: 'POST',
        silent: true,
        body: {
            email: payload.email.trim().toLowerCase(),
            password: payload.password,
            password_confirmation: payload.password_confirmation,
        },
    });
}
