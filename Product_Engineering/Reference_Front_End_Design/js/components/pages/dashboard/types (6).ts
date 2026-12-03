export type PeriodCount = {
    current: number;
    previous: number;
};
export type DashboardSetup = {
    has_company: boolean;
    has_profile: boolean;
    has_job: boolean;
    has_published_job: boolean;
    has_applicant: boolean;
    has_interviewer: boolean;
    careers_url: string | null;
};
export type DashboardAttention = {
    to_review: number;
    oldest_to_review_at: string | null;
    strong_matches: number;
    needs_feedback: number;
    ready_to_hire: number;
    closing_soon: number;
    no_applicants: number;
    drafts: number;
};
export type DashboardKpis = {
    new_applicants: PeriodCount;
    open_jobs: number;
    plan_job_limit: number | null;
    interviews_week: number;
    interviews_today: number;
    hires: PeriodCount;
};
export type JobHealthRow = {
    id: number;
    title: string;
    location: string | null;
    deadline: string | null;
    vacancy: number | null;
    applicants: number;
    new_applicants: number;
    to_review: number;
    interviewing: number;
    hired: number;
    avg_match: number | null;
    warning: 'expired' | 'closing_soon' | 'filled' | 'quiet' | null;
};
export type UpcomingInterviewRow = {
    id: number;
    applicationId: number;
    candidate: string;
    jobTitle: string;
    scheduled_at: string;
    type: string;
    interviewer: string;
    status: string;
    meeting_link?: string | null;
    location?: string | null;
};
export type QualityBand = {
    key: 'excellent' | 'good' | 'fair' | 'low';
    min: number;
    max: number;
    count: number;
};
export type DashboardInsights = {
    funnel: Record<'applied' | 'shortlisted' | 'interview' | 'selected' | 'hired' | 'rejected', number>;
    quality: { bands: QualityBand[]; pending: number };
    days: number;
    trend: { bucket: 'day' | 'week'; points: { date: string; count: number }[] };
    speed: { first_review_hours: number | null; hire_days: number | null; feedback_rate: number | null };
};
export type DashboardApplicant = {
    id: number;
    name: string;
    status: string;
    available_actions: { action: string; label: string }[];
    ats_score: number | null;
    experience_years: number | null;
    experience_months: number | null;
    applied_at: string | null;
    created_at: string | null;
    job: { id: number; title: string } | null;
};
export type DashboardOverview = {
    setup: DashboardSetup;
    attention: DashboardAttention;
    kpis: DashboardKpis;
    jobHealth: JobHealthRow[];
    overdueInterviews: UpcomingInterviewRow[];
    upcomingInterviews: UpcomingInterviewRow[];
    recentApplicants: DashboardApplicant[];
    topCandidates: DashboardApplicant[];
    insights: DashboardInsights;
};
