import type { LookupItem, LookupKind } from './types';

import { apiRequest } from '@/lib/api-client';

export async function listLookups(kind: LookupKind) {
    const items = await apiRequest<LookupItem[]>(`/lookups/${kind}`, {
        silent: true,
    });
    return [...items].sort((a, b) => a.name.localeCompare(b.name));
}

export async function createLookup(kind: LookupKind, nameInput: string) {
    return apiRequest<LookupItem>(`/lookups/${kind}`, {
        method: 'POST',
        body: { name: nameInput },
    });
}

export async function updateLookup(kind: LookupKind, id: number, nameInput: string) {
    return apiRequest<LookupItem>(`/lookups/${kind}/${id}`, {
        method: 'PATCH',
        body: { name: nameInput },
    });
}

export async function deleteLookup(kind: LookupKind, id: number) {
    return apiRequest<null>(`/lookups/${kind}/${id}`, {
        method: 'DELETE',
    });
}
