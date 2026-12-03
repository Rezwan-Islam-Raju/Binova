import { apiRequest } from '@/lib/api-client';
import type { Company } from '@/lib/company-storage';
import type { PublicJob } from '../../careers/types';
import type { CompanyJobsPage } from './types';

const PER_PAGE = 20;

export async function getPublicCompany(slug: string) {
    return apiRequest<Company>(`/public/companies/${slug}`, { silent: true });
}

export async function listCompanyJobs(slug: string, { page = 1, search = '' }: { page?: number; search?: string } = {}): Promise<CompanyJobsPage> {
    const query = new URLSearchParams({ per_page: String(PER_PAGE), page: String(page) });
    if (search) query.set('search', search);
    const response = await apiRequest<{ data: PublicJob[]; meta: CompanyJobsPage['meta'] }>(`/public/companies/${slug}/jobs?${query}`, {
        silent: true,
    });
    return { items: response.data, meta: response.meta };
}
