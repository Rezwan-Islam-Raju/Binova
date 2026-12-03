import type { PublicJob, PublicPageMeta } from '../../careers/types';

export type CareersPageMeta = PublicPageMeta | null;

export type CompanyJobsPage = {
    items: PublicJob[];
    meta: { current_page: number; last_page: number; total: number };
};
