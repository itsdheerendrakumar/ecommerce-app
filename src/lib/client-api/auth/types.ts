import {
  signupSchema,
  loginSchema,
  googleCompleteSignupSchema,
  forgotPasswordSchema,
} from "@/lib/validations/auth";
import type { z } from "zod";
import type { IDeliveryPartnerProfile } from "../admin/types";

export type SignupPayload = z.infer<typeof signupSchema>;
export type LoginPayload = z.infer<typeof loginSchema>;
export type GoogleCompleteSignupPayload = z.infer<typeof googleCompleteSignupSchema>;
export type ForgotPasswordPayload = z.infer<typeof forgotPasswordSchema>;

export interface ResetPasswordPayload {
  token: string;
  newPassword: string;
  confirmPassword?: string;
}

export type UserRole = "admin" | "customer" | "delivery-partner";

export interface SignupResponse {
  message: string;
}

export interface UpdateProfilePayload {
  name?: string;
  phone?: string;
  currentPassword?: string;
  newPassword?: string;
}

export interface MfaChallengeData {
  mfaToken: string;
  maskedEmail: string;
  expiresInSeconds: number;
  resendCooldownSeconds: number;
}

export type LoginResult =
  | { status: "authenticated" }
  | ({ status: "mfa_required" } & MfaChallengeData);

export interface LoginResponse {
  message?: string;
  data?: {
    data: LoginResult;
  };
}

export interface MfaVerifyPayload {
  mfaToken: string;
  otp: string;
}

export interface MfaResendPayload {
  mfaToken: string;
}

export interface UserProfile {
  _id: string;
  name?: string;
  email: string;
  role: UserRole;
  image?: string;
  avatar?: string;
  profile_picture?: string;
  dob?: string | Date;
  phone?: string;
  mfaEnabled?: boolean;
  deliveryPartner?: IDeliveryPartnerProfile | null;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface GoogleAuthCodePayload {
  code: string;
  rememberMe?: boolean;
}

export interface GooglePendingProfile {
  name: string;
  email: string;
  picture?: string;
}

export interface PendingGoogleSignup {
  idToken: string;
  rememberMe?: boolean;
  profile: GooglePendingProfile;
}

export type GoogleAuthResponse =
  | {
      status: "authenticated";
      user: UserProfile;
    }
  | {
      status: "needs_profile";
      idToken: string;
      rememberMe?: boolean;
      profile: GooglePendingProfile;
    };

export interface ProfileResponse {
  message?: string;
  data?: {
    data: UserProfile;
  };
  meta?: unknown;
  user?: UserProfile | null;
}
