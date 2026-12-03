export type CompanyForm = {
    name: string;
    industry: string;
    size: string;
    description: string;
    website: string;
    linkedin: string;
    facebook: string;
    address: string;
    timezone: string;
    slug: string;
};

export type CompanyFormErrors = Partial<Record<keyof CompanyForm | 'logo', string>>;

export type CreateCompanyInput = Partial<CompanyForm> & {
    name: string;
    logo?: File | null;
    remove_logo?: boolean;
};

export type CompanyDraftInput = {
    name: string;
    website?: string | null;
    country?: string | null;
};

export type CompanyDraft = {
    found: boolean;
    description: string;
    industry: string;
    size: string;
    address: string;
    website: string;
    linkedin: string;
    facebook: string;
};
