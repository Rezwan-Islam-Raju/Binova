import type { Company } from '@/lib/company-storage';
import type { JobItem, JobQuestion } from '@/pages/jobs/types';

export type PublicJob = Omit<JobItem, 'status' | 'applications_count' | 'closed_at' | 'created_at' | 'updated_at'> & {
    public_slug: string;
    accepting_applications: boolean;
    company?: Company | null;
    questions?: JobQuestion[];
};
export type PublicJobQuestion = JobQuestion;
export type PublicPageMeta = {
    title: string;
    description: string;
    url: string;
    image: string;
};
export type PublicJobListParams = {
    search?: string;
    per_page?: number;
    page?: number;
    job_type_id?: number;
    location_id?: number;
    education_label_id?: number;
};
export type ApplyPayload = {
    name: string;
    email: string;
    phone?: string;
    resume: File;
    answers?: { job_question_id: number; answer: string | string[] | boolean }[];
    website?: string;
};
