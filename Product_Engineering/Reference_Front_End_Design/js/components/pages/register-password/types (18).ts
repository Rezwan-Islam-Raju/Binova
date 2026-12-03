export type RegisterCompletePayload = {
  email: string;
  password: string;
  password_confirmation: string;
};

export type RegisterCompleteResult = {
  id: number;
  name: string;
  email: string;
};
