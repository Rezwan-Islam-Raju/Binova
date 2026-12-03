import { apiRequest } from '@/lib/api-client';
import type { CalendarInterview, Interview, InterviewPayload, InterviewResult, InterviewResultPayload } from './types';

export async function getInterviewBoard(from: string, to: string) {
    const [interviews, awaiting] = await Promise.all([
        apiRequest<CalendarInterview[]>(`/interviews?from=${from}&to=${to}`, { auth: true, silent: true }),
        apiRequest<CalendarInterview[]>('/interviews/awaiting-feedback', { auth: true, silent: true }),
    ]);

    return { interviews, awaiting };
}

export async function listInterviews(applicationId: number) {
    return apiRequest<Interview[]>(`/applications/${applicationId}/interviews`, { auth: true });
}

export async function scheduleInterview(applicationId: number, payload: InterviewPayload) {
    return apiRequest<Interview>(`/applications/${applicationId}/interviews`, { method: 'POST', auth: true, silent: true, body: payload });
}

export async function rescheduleInterview(interviewId: number, payload: InterviewPayload) {
    return apiRequest<Interview>(`/interviews/${interviewId}`, { method: 'PATCH', auth: true, silent: true, body: payload });
}

export async function cancelInterview(interviewId: number) {
    return apiRequest<Interview>(`/interviews/${interviewId}/cancel`, { method: 'POST', auth: true });
}

export async function submitInterviewResult(interviewId: number, payload: InterviewResultPayload) {
    return apiRequest<InterviewResult>(`/interviews/${interviewId}/results`, { method: 'POST', auth: true, silent: true, body: payload });
}
