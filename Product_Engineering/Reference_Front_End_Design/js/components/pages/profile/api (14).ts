import type { ChangePasswordInput, UpdateMyProfileInput } from './types';

import { apiRequest } from '@/lib/api-client';
import { AuthUser, setStoredUser } from '@/lib/auth-storage';

export async function getMe() {
    const user = await apiRequest<AuthUser>('/me', { silent: true });
    setStoredUser(user);
    return user;
}

export async function updateMyProfile(input: UpdateMyProfileInput) {
    const formData = new FormData();
    formData.append('name', input.name.trim());
    formData.append('email', input.email.trim());
    if (input.phone?.trim()) formData.append('phone', input.phone.trim());
    if (input.avatar) formData.append('avatar', input.avatar);
    if (input.remove_avatar) formData.append('remove_avatar', '1');
    if (input.current_password) formData.append('current_password', input.current_password);

    const user = await apiRequest<AuthUser>('/me', { method: 'POST', formData });
    setStoredUser(user);
    return user;
}

export function changeMyPassword(input: ChangePasswordInput) {
    return apiRequest<null>('/me/password', { method: 'PUT', body: input });
}
