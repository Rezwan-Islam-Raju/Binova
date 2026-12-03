import { isEmptyRichText } from '@/lib/rich-text';
import type {
    DraftQuestion,
    JobDraft,
    JobDraftInput,
    JobFormValues,
    JobItem,
    JobListParams,
    JobPage,
    JobPayload,
    JobQuestion,
    JobQuestionInput,
} from './types';
import { needsOptions, parseOptions } from './validation';

import { apiRequest } from '@/lib/api-client';
type PaginatedJobs = {
    data: JobItem[];
    meta: JobPage['meta'];
};

const optionalHtml = (html: string) => (isEmptyRichText(html) ? null : html.trim());
const optionalNumber = (value: string) => (value === '' ? null : Number(value));

export function toQuestionInput(draft: DraftQuestion, sortOrder: number): JobQuestionInput {
    return {
        question: draft.question.trim(),
        type: draft.type,
        is_required: draft.is_required,
        sort_order: sortOrder,
        ...(needsOptions(draft.type) ? { options: parseOptions(draft.optionsText) } : {}),
    };
}

export function toJobPayload(values: JobFormValues, questions?: DraftQuestion[]): JobPayload {
    return {
        title: values.title.trim(),
        description: values.description.trim(),
        requirements: optionalHtml(values.requirements),
        responsibilities: optionalHtml(values.responsibilities),
        benefits: optionalHtml(values.benefits),
        job_type_id: optionalNumber(values.job_type_id),
        location_id: optionalNumber(values.location_id),
        education_label_id: optionalNumber(values.education_label_id),
        years_of_experience: optionalNumber(values.years_of_experience),
        salary_min: optionalNumber(values.salary_min),
        salary_max: optionalNumber(values.salary_max),
        salary_currency: values.salary_currency.trim() || null,
        salary_period_id: optionalNumber(values.salary_period_id),
        is_salary_visible: values.is_salary_visible,
        is_salary_negotiable: values.is_salary_negotiable,
        auto_screen: values.auto_screen,
        auto_screen_min_score: optionalNumber(values.auto_screen_min_score),
        auto_reject: values.auto_reject,
        vacancy: optionalNumber(values.vacancy),
        deadline: values.deadline || null,
        ...(questions ? { questions: questions.filter((draft) => draft.question.trim()).map((draft, index) => toQuestionInput(draft, index)) } : {}),
    };
}

function toQuery(params: JobListParams = {}) {
    const query = new URLSearchParams();
    if (params.status) query.set('status', params.status);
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

export async function listJobs(params: JobListParams = {}): Promise<JobPage> {
    const qs = toQuery(params);
    const page = await apiRequest<PaginatedJobs>(`/jobs${qs ? `?${qs}` : ''}`, {
        silent: true,
    });
    return { items: page.data, meta: page.meta };
}

export async function getJob(jobId: number) {
    return apiRequest<JobItem>(`/jobs/${jobId}`, {
        silent: true,
    });
}

export async function createJob(payload: JobPayload) {
    return apiRequest<JobItem>('/jobs', {
        method: 'POST',
        body: payload,
    });
}

export async function updateJob(jobId: number, payload: Partial<JobPayload>) {
    return apiRequest<JobItem>(`/jobs/${jobId}`, {
        method: 'PATCH',
        body: payload,
    });
}

export async function publishJob(jobId: number) {
    return apiRequest<JobItem>(`/jobs/${jobId}/publish`, {
        method: 'POST',
    });
}

export async function closeJob(jobId: number) {
    return apiRequest<JobItem>(`/jobs/${jobId}/close`, {
        method: 'POST',
    });
}

export async function archiveJob(jobId: number) {
    return apiRequest<JobItem>(`/jobs/${jobId}/archive`, {
        method: 'POST',
    });
}

export async function deleteJob(jobId: number) {
    return apiRequest<null>(`/jobs/${jobId}`, {
        method: 'DELETE',
    });
}

export async function addJobQuestion(jobId: number, input: JobQuestionInput) {
    return apiRequest<JobQuestion>(`/jobs/${jobId}/questions`, {
        method: 'POST',
        body: input,
    });
}

export async function updateJobQuestion(jobId: number, questionId: number, input: JobQuestionInput) {
    return apiRequest<JobQuestion>(`/jobs/${jobId}/questions/${questionId}`, {
        method: 'PATCH',
        body: input,
    });
}

export async function deleteJobQuestion(jobId: number, questionId: number) {
    return apiRequest<null>(`/jobs/${jobId}/questions/${questionId}`, {
        method: 'DELETE',
    });
}

export async function draftJob(input: JobDraftInput) {
    return apiRequest<JobDraft>('/jobs/draft', {
        method: 'POST',
        auth: true,
        body: input,
        silent: true,
    });
}
