import type { PaginatedMeta } from '@/lib/pagination';

export type ApplicationJob = {
    id: number;
    title: string;
    slug?: string;
    status?: string;
    company_name?: string | null;
};
export type ApplicationAnswer = {
    id: number;
    answer?: string | string[] | boolean | null;
    question?: {
        id?: number;
        question?: string;
        type?: string;
    } | null;
};
export type ApplicationNote = {
    id: number;
    note: string;
    user?: { id: number; name: string } | null;
    created_at?: string | null;
};
export type ApplicationStatusHistory = {
    id: number;
    status: string;
    note?: string | null;
    changed_by?: { id: number; name: string } | null;
    created_at?: string | null;
};
export type ApplicationMailLog = {
    id: number;
    to: string;
    subject: string;
    body: string;
    template_type?: string | null;
    sent_at?: string | null;
    sent_by?: { id: number; name: string } | null;
};
export type ApplicationItem = {
    id: number;
    name: string;
    email: string;
    phone?: string | null;
    resume_url?: string | null;
    status: string;
    available_actions: { action: ApplicationStatusAction; label: string }[];
    can_schedule_interview: boolean;
    ats_score?: number | null;
    analysis_status?: string;
    insights?: ApplicationInsights | null;
    experience_years?: number | null;
    experience_months?: number | null;

    profile?: CandidateProfile | null;
    applied_at?: string | null;
    created_at?: string | null;
    job?: ApplicationJob | null;
    answers?: ApplicationAnswer[];
    notes?: ApplicationNote[];
    status_histories?: ApplicationStatusHistory[];
    other_applications_count?: number;
    other_applications?: OtherApplication[];
};
export type OtherApplication = {
    id: number;
    status: string;
    ats_score: number | null;
    applied_at: string | null;
    job: { id: number; title: string } | null;
};
export type ApplicationInsights = {
    summary: string | null;
    matched_keywords: string[];
    missing_keywords: string[];
    screening: { question: string; fit: 'strong' | 'partial' | 'weak' | 'unknown'; notes: string | null }[];
};
export type ApplicationStatusAction = 'shortlist' | 'reject' | 'select' | 'hire' | 'restore';
export type BulkAction = 'shortlist' | 'reject';
export type ApplicationPage = {
    items: ApplicationItem[];
    meta: (PaginatedMeta & { status_counts?: Record<string, number> }) | null;
};
export type BulkActionResult = { updated: number; skipped: number; emails: number };
export type ApplicationListParams = {
    per_page?: number;
    page?: number;
    sort?: 'newest' | 'oldest' | 'best_match';
    status?: string;
    search?: string;
    job_id?: number;
    score_min?: number;
    score_max?: number;
    date_from?: string;
    date_to?: string;
};

export type CandidateContact = {
    email?: string | null;
    phone?: string | null;
    linkedin?: string | null;
    location?: string | null;
};
export type CandidateExperience = {
    job_title: string;
    company: string;
    start_date?: string | null;
    end_date?: string | null;
    description?: string[];
};
export type CandidateEducation = {
    degree: string;
    institution: string;
    start_date?: string | null;
    end_date?: string | null;
};
export type CandidateCertification = {
    name: string;
    issuer?: string | null;
    date?: string | null;
};
export type CandidateProject = {
    name: string;
    description?: string | null;
    technologies?: string[];
    url?: string | null;
};
export type CandidateAtsScores = {
    experience_year?: number | null;
    skills_match?: number | null;
    experience_match?: number | null;
    requirements_match?: number | null;
    screening_fit?: number | null;
    overall_score?: number | null;
};
export type CandidateProfile = {
    name: string;
    contact?: CandidateContact | null;
    summary?: string | null;
    skills?: string[];
    experience?: CandidateExperience[];
    education?: CandidateEducation[];
    certifications?: CandidateCertification[];
    projects?: CandidateProject[];
    ats_scores?: CandidateAtsScores | null;
};
export type ApplicationStatusResult = ApplicationItem & {
    email_sent?: boolean;
    email_type?: string | null;
};
