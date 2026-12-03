import { apiRequest } from '@/lib/api-client';
import type { ResetPasswordPayload } from './types';

export function resetPassword(payload: ResetPasswordPayload) {
    return apiRequest<null>('/auth/password/reset', {
        method: 'POST',
        silent: true,
        body: {
            email: payload.email.trim().toLowerCase(),
            password: payload.password,
            password_confirmation: payload.password_confirmation,
        },
    });
}
