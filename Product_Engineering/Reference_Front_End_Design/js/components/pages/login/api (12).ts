import { apiRequest } from '@/lib/api-client';
import type { LoginPayload, LoginResult } from './types';

export function login(payload: LoginPayload) {
    return apiRequest<LoginResult>('/auth/login', {
        method: 'POST',
        silent: true,
        body: {
            email: payload.email.trim().toLowerCase(),
            password: payload.password,
            remember: Boolean(payload.remember),
        },
    });
}
