import instance from "../axios";
import type {
  SignupPayload,
  LoginPayload,
  SignupResponse,
  LoginResponse,
  ProfileResponse,
  GoogleAuthCodePayload,
  GoogleAuthResponse,
  GoogleCompleteSignupPayload,
  ForgotPasswordPayload,
  ResetPasswordPayload,
} from "./types";

export async function signup(payload: SignupPayload): Promise<SignupResponse> {
  const response = await instance.post<SignupResponse>("/signup", payload);
  return response.data;
}

export async function login(payload: LoginPayload): Promise<LoginResponse> {
  const response = await instance.post<LoginResponse>("/login", payload);
  return response.data;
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

