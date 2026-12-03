export type VerifyResetPayload = {
  email: string;
  otp: string;
};

export type ResendResetPayload = {
  email: string;
};

export type VerifyResetResult = {
  email: string;
};
