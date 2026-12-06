import "server-only";
import { LOGIN_PAGE_TEST_USER_EMAILS } from "@/services/common/changePassword";

export { LOGIN_PAGE_TEST_USER_EMAILS };

export const MFA_OTP_LENGTH = 6;
export const MFA_OTP_TTL_MS = 10 * 60 * 1000;
export const MFA_RESEND_COOLDOWN_MS = 60 * 1000;
export const MFA_MAX_ATTEMPTS = 5;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isDemoUserEmail(email?: string | null): boolean {
  if (!email) return false;
  return LOGIN_PAGE_TEST_USER_EMAILS.has(normalizeEmail(email));
}
