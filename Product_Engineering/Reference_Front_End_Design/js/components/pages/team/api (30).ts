import { apiRequest } from '@/lib/api-client';
import type { NewTeamMember, TeamMember } from './types';

export async function listTeam() {
    return apiRequest<TeamMember[]>('/team', { auth: true, silent: true });
}

export async function addTeamMember(payload: NewTeamMember) {
    return apiRequest<TeamMember>('/team', { method: 'POST', auth: true, silent: true, body: payload });
}

export async function changeTeamRole(memberId: number, role: 'admin' | 'member') {
    return apiRequest<TeamMember>(`/team/${memberId}`, { method: 'PATCH', auth: true, body: { role } });
}

export async function resendTeamWelcome(memberId: number) {
    return apiRequest<null>(`/team/${memberId}/resend-welcome`, { method: 'POST', auth: true });
}

export async function removeTeamMember(memberId: number) {
    return apiRequest<null>(`/team/${memberId}`, { method: 'DELETE', auth: true });
}
