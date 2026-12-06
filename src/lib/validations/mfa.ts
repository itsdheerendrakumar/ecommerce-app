import { z } from "zod";

export const mfaOtpSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Please enter a valid 6-digit verification code");

export const mfaVerifySchema = z.object({
  mfaToken: z.string().min(1, "Verification session is missing"),
  otp: mfaOtpSchema,
});

export type MfaVerifyFormData = z.infer<typeof mfaVerifySchema>;

export const mfaResendSchema = z.object({
  mfaToken: z.string().min(1, "Verification session is missing"),
});

export type MfaResendPayload = z.infer<typeof mfaResendSchema>;
