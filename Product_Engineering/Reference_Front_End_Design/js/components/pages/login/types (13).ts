export type LoginPayload = {
    email: string;
    password: string;
    remember?: boolean;
};

export type LoginResult = {
    id: number;
    name: string;
    email: string;
    redirect_to?: string;
};
