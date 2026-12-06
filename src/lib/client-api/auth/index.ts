import instance from "../axios";
import type {
  SignupPayload,
  LoginPayload,
  SignupResponse,
  LoginResult,
  ProfileResponse,
  GoogleAuthCodePayload,
  GoogleAuthResponse,
  GoogleCompleteSignupPayload,
  ForgotPasswordPayload,
  ResetPasswordPayload,
  MfaChallengeData,
  MfaVerifyPayload,
  MfaResendPayload,
} from "./types";

export async function signup(payload: SignupPayload): Promise<SignupResponse> {
  const response = await instance.post<SignupResponse>("/signup", payload);
  return response.data;
}

export async function login(payload: LoginPayload): Promise<LoginResult> {
  const response = await instance.post<{
    message: string;
    data: { data: LoginResult };
  }>("/login", payload);
  return response.data.data.data;
}

export async function verifyLoginMfa(
  payload: MfaVerifyPayload
): Promise<{ status: "authenticated" }> {
  const response = await instance.post<{
    message: string;
    data: { data: { status: "authenticated" } };
  }>("/mfa/verify", payload);
  return response.data.data.data;
}

export async function resendLoginMfa(
  payload: MfaResendPayload
): Promise<MfaChallengeData> {
  const response = await instance.post<{
    message: string;
    data: { data: MfaChallengeData };
  }>("/mfa/resend", payload);
  return response.data.data.data;
}

export async function initiateMfaSetup(): Promise<MfaChallengeData> {
  const response = await instance.post<{
    message: string;
    data: { data: MfaChallengeData };
  }>("/mfa/setup", {});
  return response.data.data.data;
}

export async function verifyMfaSetup(
  payload: MfaVerifyPayload
): Promise<{ mfaEnabled: true }> {
  const response = await instance.post<{
    message: string;
    data: { data: { mfaEnabled: true } };
  }>("/mfa/setup/verify", payload);
  return response.data.data.data;
}

export async function disableMfa(): Promise<{ mfaEnabled: false }> {
  const response = await instance.post<{
    message: string;
    data: { data: { mfaEnabled: false } };
  }>("/mfa/disable", {});
  return response.data.data.data;
}

export async function authenticateWithGoogle(
  payload: GoogleAuthCodePayload
): Promise<GoogleAuthResponse> {
  const response = await instance.post<{
    message: string;
    data: { data: GoogleAuthResponse };
  }>("/google", payload);
  return response.data.data.data;
}

export async function completeGoogleSignup(
  payload: GoogleCompleteSignupPayload
): Promise<GoogleAuthResponse> {
  const response = await instance.post<{
    message: string;
    data: { data: GoogleAuthResponse };
  }>("/google/complete", payload);
  return response.data.data.data;
}

export async function getProfile(): Promise<ProfileResponse> {
  const response = await instance.get<ProfileResponse>("/me");
  const rawData = response.data;
  const user = rawData?.data?.data ?? rawData?.user ?? null;
  return {
    ...rawData,
    user,
  };
}

export async function logout() {
  const response = await instance.post("/logout", {});
  return response.data;
}

export async function forgotPassword(
  payload: ForgotPasswordPayload
): Promise<{ message: string }> {
  const response = await instance.post<{ message: string }>("/forgot-password", payload);
  return response.data;
}

export async function resetPassword(
  payload: ResetPasswordPayload
): Promise<{ message: string }> {
  const response = await instance.post<{ message: string }>("/reset-password", payload);
  return response.data;
}

export { changePassword } from "../common";

