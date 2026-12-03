export type RegisterVerifyPayload = {
  email: string;
  otp: string;
};

export type RegisterResendPayload = {
  email: string;
};

export type RegisterVerifyResult = {
  email: string;
};
