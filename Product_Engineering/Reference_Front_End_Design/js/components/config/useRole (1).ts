import type { SharedData } from '@/types';
import { usePage } from '@inertiajs/react';

export function useRole() {
    const role = usePage<SharedData>().props.auth.user?.role ?? 'member';

    return { role, isOwner: role === 'owner', canManage: role === 'owner' || role === 'admin' };
}
