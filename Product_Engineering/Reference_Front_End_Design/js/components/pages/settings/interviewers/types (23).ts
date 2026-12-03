export type SoloInterview = {
    id: number;
    candidate: string | null;
    scheduled_at: string | null;
};

export type Interviewer = {
    id: number;
    name: string;
    email: string;
    phone?: string | null;
    designation?: string | null;
    avatar?: string | null;
    upcoming_interviews_count: number;
    solo_interviews: SoloInterview[];
    created_at?: string | null;
    updated_at?: string | null;
};

export type InterviewerForm = {
    name: string;
    email: string;
    phone: string;
    designation: string;
    avatar: File | null;
    avatarUrl: string | null;
    removeAvatar: boolean;
};

export type InterviewerFormErrors = Partial<Record<'name' | 'email' | 'phone' | 'designation' | 'avatar', string>>;
