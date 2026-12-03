import type {
    ApplicationItem,
    ApplicationListParams,
    ApplicationMailLog,
    ApplicationNote,
    ApplicationPage,
    ApplicationStatusAction,
    ApplicationStatusResult,
    BulkAction,
    BulkActionResult,
} from './types';

import { apiRequest } from '@/lib/api-client';
type PaginatedApplications = {
    data: ApplicationItem[];
    meta: ApplicationPage['meta'];
};

function toQuery(params: ApplicationListParams = {}) {
    const query = new URLSearchParams();
    if (params.status) query.set('status', params.status);
    if (params.search) query.set('search', params.search);
    if (params.job_id != null) query.set('job_id', String(params.job_id));
    if (params.score_min != null) query.set('score_min', String(params.score_min));
    if (params.score_max != null) query.set('score_max', String(params.score_max));
    if (params.date_from) query.set('date_from', params.date_from);
    if (params.date_to) query.set('date_to', params.date_to);
    if (params.sort) query.set('sort', params.sort);
    if (params.page != null) query.set('page', String(params.page));
    if (params.per_page != null) query.set('per_page', String(params.per_page));
    return query.toString();
}

export async function listApplications(params: ApplicationListParams = {}): Promise<ApplicationPage> {
    const qs = toQuery(params);
    const page = await apiRequest<PaginatedApplications>(`/applications${qs ? `?${qs}` : ''}`, {
        auth: true,
    });
    return { items: page.data, meta: page.meta };
}

export async function listAllApplications(params: ApplicationListParams = {}) {
    const first = await listApplications({ ...params, per_page: 100, page: 1 });
    const items = [...first.items];
    for (let page = 2; page <= (first.meta?.last_page ?? 1); page += 1) {
        items.push(...(await listApplications({ ...params, per_page: 100, page })).items);
    }
    return items;
}

export async function getApplication(applicationId: number) {
    return apiRequest<ApplicationItem>(`/applications/${applicationId}`, {
        auth: true,
    });
}

export async function addApplicationNote(applicationId: number, note: string) {
    return apiRequest<ApplicationNote>(`/applications/${applicationId}/notes`, {
        method: 'POST',
        auth: true,
        body: { note },
    });
}

export async function listApplicationMailLogs(applicationId: number) {
    return apiRequest<ApplicationMailLog[]>(`/applications/${applicationId}/mail-logs`, {
        auth: true,
    });
}

async function statusAction(applicationId: number, action: ApplicationStatusAction, note?: string) {
    return apiRequest<ApplicationStatusResult>(`/applications/${applicationId}/${action}`, {
        method: 'POST',
        auth: true,
        body: note ? { note } : {},
    });
}

export function shortlistApplication(id: number, note?: string) {
    return statusAction(id, 'shortlist', note);
}

export function rejectApplication(id: number, note?: string) {
    return statusAction(id, 'reject', note);
}

export function selectApplication(id: number, note?: string) {
    return statusAction(id, 'select', note);
}

export function hireApplication(id: number, note?: string) {
    return statusAction(id, 'hire', note);
}

export function restoreApplication(id: number, note?: string) {
    return statusAction(id, 'restore', note);
}

export function bulkStatusAction(action: BulkAction, ids: number[]) {
    return apiRequest<BulkActionResult>(`/applications/bulk/${action}`, {
        method: 'POST',
        auth: true,
        body: { ids },
    });
}
