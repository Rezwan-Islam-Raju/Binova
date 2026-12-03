import type { CompanyDraft, CompanyDraftInput, CreateCompanyInput } from './types';

import { apiRequest } from '@/lib/api-client';
import { clearStoredCompany, setStoredCompany, type Company } from '@/lib/company-storage';

const TEXT_FIELDS = ['name', 'website', 'linkedin', 'facebook', 'description', 'industry', 'size', 'address', 'timezone', 'slug'] as const;

function buildCompanyFormData(input: CreateCompanyInput) {
    const formData = new FormData();
    for (const key of TEXT_FIELDS) {
        const value = input[key];
        if (value !== undefined) formData.append(key, value.trim());
    }
    if (input.logo) formData.append('logo', input.logo);
    if (input.remove_logo) formData.append('remove_logo', '1');
    return formData;
}

export async function fetchMyCompany(): Promise<Company | null> {
    const company = await apiRequest<Company | null>('/company', {
        silent: true,
    });
    if (!company) {
        clearStoredCompany();
        return null;
    }
    setStoredCompany(company);
    return company;
}

export async function getMyCompany(): Promise<Company | null> {
    try {
        return await fetchMyCompany();
    } catch {
        clearStoredCompany();
        return null;
    }
}

export async function createCompany(input: CreateCompanyInput) {
    const company = await apiRequest<Company>('/company', {
        method: 'POST',
        formData: buildCompanyFormData(input),
    });
    setStoredCompany(company);
    return company;
}

export async function updateCompany(input: CreateCompanyInput) {
    const company = await apiRequest<Company>('/company/update', {
        method: 'POST',
        formData: buildCompanyFormData(input),
    });
    setStoredCompany(company);
    return company;
}

export async function draftCompany(input: CompanyDraftInput) {
    return apiRequest<CompanyDraft>('/company/draft', {
        method: 'POST',
        auth: true,
        body: input,
        silent: true,
    });
}
