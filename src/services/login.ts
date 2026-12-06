import "server-only";

import { connectDb } from "@/lib/db";
import User from "@/models/user.model";
import { comparePassword } from "@/lib/bycrypt";
import type { LoginPayload } from "@/lib/client-api/auth/types";
import ApiError from "@/lib/api-error";
import { isDemoUserEmail, normalizeEmail } from "@/constants/auth";
import {
  buildCaseInsensitiveEmailQuery,
  issueAuthSessionCookies,
} from "@/lib/auth-session";
import {
  startLoginMfaChallenge,
  type MfaChallengeResponse,
} from "@/services/mfa";

export type LoginServiceResult =
  | { status: "authenticated" }
  | ({ status: "mfa_required" } & MfaChallengeResponse);

export async function login(payload: LoginPayload): Promise<LoginServiceResult> {
  await connectDb();
  const normalizedEmail = normalizeEmail(payload.email);

  const user = await User.findOne(
    buildCaseInsensitiveEmailQuery(normalizedEmail)
  );

  if (!user || !user.password) {
    throw new ApiError(400, "Invalid credentials");
  }

  if (user.is_active === false) {
    throw new ApiError(
      403,
      "Your account has been deactivated. Please contact support."
    );
  }

  const isMatched = await comparePassword(user.password, payload.password);
  if (!isMatched) {
    throw new ApiError(400, "Invalid credentials");
  }

  // Demo users and accounts with MFA disabled log in directly without OTP
  if (isDemoUserEmail(user.email || normalizedEmail) || !user.mfaEnabled) {
    await issueAuthSessionCookies(
      { _id: user._id, role: user.role },
      payload.rememberMe
    );
    return { status: "authenticated" };
  }

  const mfaChallenge = await startLoginMfaChallenge(
    user,
    Boolean(payload.rememberMe)
  );

  return {
    status: "mfa_required",
    ...mfaChallenge,
  };
}
