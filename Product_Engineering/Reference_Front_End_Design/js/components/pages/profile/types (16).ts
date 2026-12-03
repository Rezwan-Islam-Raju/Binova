export type UpdateMyProfileInput = {
    name: string;
    email: string;
    phone?: string | null;
    avatar?: File | null;
    remove_avatar?: boolean;
    current_password?: string | null;
};

export type ChangePasswordInput = {
    current_password: string;
    password: string;
    password_confirmation: string;
};
