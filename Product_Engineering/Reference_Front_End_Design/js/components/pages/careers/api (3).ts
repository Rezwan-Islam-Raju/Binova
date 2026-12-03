import type { ApplyPayload, PublicJob, PublicJobListParams } from './types';

import { apiRequest } from '@/lib/api-client';
import type { ListResult } from '@/lib/pagination';

type PaginatedPublicJobs = {
    data: PublicJob[];
    meta: ListResult<PublicJob>['meta'];
};

function toQuery(params: PublicJobListParams = {}) {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.job_type_id != null) query.set('job_type_id', String(params.job_type_id));
    if (params.location_id != null) query.set('location_id', String(params.location_id));
    if (params.education_label_id != null) {
        query.set('education_label_id', String(params.education_label_id));
    }
    if (params.page != null) query.set('page', String(params.page));
    if (params.per_page != null) query.set('per_page', String(params.per_page));
    return query.toString();
}

export async function listPublicJobs(params: PublicJobListParams = {}): Promise<ListResult<PublicJob>> {
    const qs = toQuery(params);
    const response = await apiRequest<PaginatedPublicJobs>(`/public/jobs${qs ? `?${qs}` : ''}`, { silent: true });

    return {
        items: response.data,
        meta: response.meta,
    };
}

export async function getPublicJob(slug: string) {
    return apiRequest<PublicJob>(`/public/jobs/${slug}`, {
        silent: true,
    });
}

export async function applyToJob(jobId: number, payload: ApplyPayload) {
    const formData = new FormData();
    formData.append('name', payload.name.trim());
    formData.append('email', payload.email.trim());
    if (payload.phone?.trim()) formData.append('phone', payload.phone.trim());
    formData.append('resume', payload.resume);
    formData.append('answers', JSON.stringify(payload.answers || []));
    if (payload.website) formData.append('website', payload.website);

    return apiRequest<{ ok: true; application_id: number | null }>(`/public/jobs/${jobId}/apply`, {
        method: 'POST',
        formData,
        silent: true,
    });
}
