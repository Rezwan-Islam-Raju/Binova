export type InterviewType = 'online' | 'offline' | 'phone';
export type InterviewStatus = 'scheduled' | 'completed' | 'cancelled' | 'rescheduled' | 'no_show' | string;
export type InterviewPerson = {
    id: number;
    name: string;
    email?: string;
};
export type InterviewResult = {
    id: number;
    rating?: number | null;
    feedback?: string | null;
    recommendation?: string | null;
    interviewer?: InterviewPerson | null;
    created_at?: string | null;
};
export type Interview = {
    id: number;
    type: InterviewType | string;
    status: InterviewStatus;
    scheduled_at: string;
    location?: string | null;
    meeting_link?: string | null;
    notes?: string | null;
    scheduler?: InterviewPerson | null;
    interviewers?: InterviewPerson[];
    results?: InterviewResult[];
    created_at?: string | null;
};
export type InterviewPayload = {
    type: InterviewType;
    scheduled_at: string;
    location?: string | null;
    meeting_link?: string | null;
    notes?: string | null;
    interviewer_ids: number[];
};
export type InterviewDraft = Partial<Omit<InterviewPayload, 'type'>> & { type?: string };
export type InterviewFormValues = {
    type: string;
    scheduledAt: string;
    meetingLink: string;
    location: string;
    interviewerIds: number[];
};
export type InterviewResultPayload = {
    rating: number;
    feedback?: string | null;
    recommendation?: string | null;
};
export type CalendarInterview = {
    id: number;
    application_id: number;
    candidate: string;
    job_title: string | null;
    scheduled_at: string;
    type: InterviewType | string;
    status: InterviewStatus;
    meeting_link: string | null;
    location: string | null;
    notes: string | null;
    interviewers: InterviewPerson[];
    recommendation: string | null;
};
