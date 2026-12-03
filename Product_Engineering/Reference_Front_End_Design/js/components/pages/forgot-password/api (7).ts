import { apiRequest } from '@/lib/api-client';
import type { ForgotPasswordPayload, ForgotPasswordResult } from './types';

export function sendPasswordResetOtp(payload: ForgotPasswordPayload) {
    return apiRequest<ForgotPasswordResult>('/auth/password/forgot', {
        method: 'POST',
        silent: true,
        body: {
            email: payload.email.trim().toLowerCase(),
        },
    });
}
