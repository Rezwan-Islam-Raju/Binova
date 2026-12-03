import type { InterviewFormValues } from './types';

export const RECOMMENDATIONS = ['Strong hire', 'Hire', 'Maybe', 'No hire'];

export function validateInterviewForm({ type, scheduledAt, meetingLink, location, interviewerIds }: InterviewFormValues) {
    if (!scheduledAt) return 'Pick a date and time.';
    if (!interviewerIds.length) return 'Pick at least one interviewer.';
    if (type === 'online' && !meetingLink.trim()) return 'Add the meeting link.';
    if (type === 'offline' && !location.trim()) return 'Add the location.';
    return null;
}

export function validateInterviewResult(rating: string) {
    return rating ? null : 'Pick a rating.';
}
