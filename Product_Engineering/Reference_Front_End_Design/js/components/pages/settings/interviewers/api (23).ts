import { apiRequest } from '@/lib/api-client';
import type { Interviewer, InterviewerForm } from './types';

function buildInterviewerFormData(form: InterviewerForm) {
    const formData = new FormData();
    formData.append('name', form.name.trim());
    formData.append('email', form.email.trim());
    formData.append('phone', form.phone.trim());
    formData.append('designation', form.designation.trim());
    if (form.avatar) formData.append('avatar', form.avatar);
    if (form.removeAvatar && !form.avatar) formData.append('remove_avatar', '1');
    return formData;
}

export async function listInterviewers() {
    return apiRequest<Interviewer[]>('/interviewers', { silent: true });
}

export async function createInterviewer(form: InterviewerForm) {
    return apiRequest<Interviewer>('/interviewers', {
        method: 'POST',
        formData: buildInterviewerFormData(form),
    });
}

export async function updateInterviewer(id: number, form: InterviewerForm) {
    return apiRequest<Interviewer>(`/interviewers/${id}`, {
        method: 'POST',
        formData: buildInterviewerFormData(form),
    });
}

export async function deleteInterviewer(id: number) {
    return apiRequest<null>(`/interviewers/${id}`, { method: 'DELETE' });
}
