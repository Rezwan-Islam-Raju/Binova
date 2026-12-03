import type { DashboardApplicant, DashboardOverview } from './types';

import { apiRequest } from '@/lib/api-client';

export function getDashboardOverview(days: number) {
    return apiRequest<DashboardOverview>(`/dashboard?days=${days}`, { auth: true, silent: true });
}

export function shortlistCandidate(id: number) {
    return apiRequest<DashboardApplicant>(`/applications/${id}/shortlist`, { method: 'POST', auth: true, body: {} });
}
