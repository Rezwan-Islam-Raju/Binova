import { apiRequest } from '@/lib/api-client';
import type { ResendResetPayload, VerifyResetPayload, VerifyResetResult } from './types';

export function verifyPasswordResetOtp(payload: VerifyResetPayload) {
    return apiRequest<VerifyResetResult>('/auth/password/verify-otp', {
        method: 'POST',
        silent: true,
        body: {
            email: payload.email.trim().toLowerCase(),
            otp: payload.otp.trim(),
        },
    });
}

export function resendPasswordResetOtp(payload: ResendResetPayload) {
    return apiRequest<VerifyResetResult>('/auth/password/resend-otp', {
        method: 'POST',
        silent: true,
        body: {
            email: payload.email.trim().toLowerCase(),
        },
    });
}
