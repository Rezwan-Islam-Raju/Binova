export type TeamRole = 'owner' | 'admin' | 'member';
export type TeamMember = {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    avatar: string | null;
    role: TeamRole;
    joined_at: string | null;
    is_you: boolean;
};
export type NewTeamMember = {
    name: string;
    email: string;
    phone: string;
    role: 'admin' | 'member';
    password: string;
};
