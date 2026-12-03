export type LookupItem = {
    id: number;
    name: string;
    slug?: string;
    jobs_count: number;
};
export type LookupKind = 'job_types' | 'locations' | 'education' | 'currencies' | 'salary_periods';
