import { apiRequest } from '@/lib/api-client';
import type { RegisterResendPayload, RegisterVerifyPayload, RegisterVerifyResult } from './types';

export function verifyRegistrationOtp(payload: RegisterVerifyPayload) {
    return apiRequest<RegisterVerifyResult>('/auth/register/verify-otp', {
        method: 'POST',
        silent: true,
        body: {
            email: payload.email.trim().toLowerCase(),
            otp: payload.otp.trim(),
        },
    });
}

export function resendRegistrationOtp(payload: RegisterResendPayload) {
    return apiRequest<RegisterVerifyResult>('/auth/register/resend-otp', {
        method: 'POST',
        silent: true,
        body: {
            email: payload.email.trim().toLowerCase(),
        },
    });
}
