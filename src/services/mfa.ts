import "server-only";
import crypto from "node:crypto";
import { connectDb } from "@/lib/db";
import User from "@/models/user.model";
import ApiError from "@/lib/api-error";
import { sendMfaOtpEmail } from "@/lib/resend";
import {
  MFA_MAX_ATTEMPTS,
  MFA_OTP_TTL_MS,
  MFA_RESEND_COOLDOWN_MS,
  isDemoUserEmail,
} from "@/constants/auth";
import { issueAuthSessionCookies } from "@/lib/auth-session";
import {
  signMfaChallengeToken,
  verifyMfaChallengeToken,
  type MfaChallengePurpose,
} from "@/lib/jsonwebtoken";

const MFA_CHALLENGE_SELECT =
  "+mfaChallengeIdHash +mfaOtpHash +mfaOtpExpiresAt +mfaOtpLastSentAt +mfaOtpAttempts +mfaChallengePurpose";

const MFA_UNSET_FIELDS = {
  mfaChallengeIdHash: 1,
  mfaOtpHash: 1,
  mfaOtpExpiresAt: 1,
  mfaOtpLastSentAt: 1,
  mfaOtpAttempts: 1,
  mfaChallengePurpose: 1,
} as const;

export interface MfaChallengeResponse {
  mfaToken: string;
  maskedEmail: string;
  expiresInSeconds: number;
  resendCooldownSeconds: number;
}

interface MfaUserDoc {
  _id: unknown;
  name?: string;
  email?: string;
  role?: string;
  is_active?: boolean;
  mfaEnabled?: boolean;
  mfaChallengeIdHash?: string;
  mfaOtpHash?: string;
  mfaOtpExpiresAt?: Date;
  mfaOtpLastSentAt?: Date;
  mfaOtpAttempts?: number;
  mfaChallengePurpose?: MfaChallengePurpose;
}

function getMfaOtpHmacSecret(): string {
  const jwtSecret = process.env.JWT_SECRET?.trim();
  if (!jwtSecret) {
    throw new ApiError(500, "JWT_SECRET is not configured");
  }
  return crypto
    .createHmac("sha256", jwtSecret)
    .update("ecommerce-mfa-otp-v1")
    .digest("hex");
}

function hashMfaValue(value: string): string {
  return crypto
    .createHmac("sha256", getMfaOtpHmacSecret())
    .update(value)
    .digest("hex");
}

function verifyHashedValue(plainValue: string, expectedHexHash?: string): boolean {
  if (!expectedHexHash) return false;
  const actualBuf = Buffer.from(hashMfaValue(plainValue), "hex");
  const expectedBuf = Buffer.from(expectedHexHash, "hex");
  if (actualBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function generateSixDigitOtp(): string {
  return crypto.randomInt(100_000, 1_000_000).toString();
}

export function maskEmailAddress(email: string): string {
  const [localPart = "", domainPart = ""] = email.trim().split("@");
  if (!localPart || !domainPart) return email;
  const visiblePrefix =
    localPart.length <= 2 ? localPart.slice(0, 1) : localPart.slice(0, 2);
  return `${visiblePrefix}***@${domainPart}`;
}

async function clearUserMfaChallenge(userId: unknown): Promise<void> {
  await User.updateOne({ _id: userId }, { $unset: MFA_UNSET_FIELDS });
}

async function issueMfaChallenge(params: {
  user: MfaUserDoc;
  purpose: MfaChallengePurpose;
  rememberMe?: boolean;
  enforceCooldown?: boolean;
}): Promise<MfaChallengeResponse> {
  const { user, purpose, rememberMe = false, enforceCooldown = false } = params;

  if (user.is_active === false) {
    throw new ApiError(
      403,
      "Your account has been deactivated. Please contact support."
    );
  }

  if (isDemoUserEmail(user.email)) {
    throw new ApiError(403, "MFA cannot be done for this user");
  }

  if (!user.email) {
    throw new ApiError(
      400,
      "An email address is required for two-factor authentication"
    );
  }

  if (
    enforceCooldown &&
    user.mfaOtpLastSentAt &&
    user.mfaChallengePurpose === purpose
  ) {
    const elapsedMs = Date.now() - user.mfaOtpLastSentAt.getTime();
    if (elapsedMs < MFA_RESEND_COOLDOWN_MS) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((MFA_RESEND_COOLDOWN_MS - elapsedMs) / 1000)
      );
      throw new ApiError(
        429,
        `Please wait ${retryAfterSeconds}s before requesting a new verification code.`
      );
    }
  }

  const challengeId = crypto.randomBytes(16).toString("hex");
  const otp = generateSixDigitOtp();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + MFA_OTP_TTL_MS);

  await User.updateOne(
    { _id: user._id },
    {
      $set: {
        mfaChallengeIdHash: hashMfaValue(challengeId),
        mfaOtpHash: hashMfaValue(otp),
        mfaOtpExpiresAt: expiresAt,
        mfaOtpLastSentAt: now,
        mfaOtpAttempts: 0,
        mfaChallengePurpose: purpose,
      },
    }
  );

  try {
    await sendMfaOtpEmail({
      to: user.email,
      name: user.name,
      otp,
      expiresInMinutes: Math.round(MFA_OTP_TTL_MS / 60_000),
      purpose,
    });
  } catch (error) {
    await clearUserMfaChallenge(user._id);
    throw error;
  }

  const expiresInSeconds = Math.round(MFA_OTP_TTL_MS / 1000);
  const mfaToken = signMfaChallengeToken({
    userId: String(user._id),
    challengeId,
    purpose,
    rememberMe,
    expiresInSeconds,
  });

  return {
    mfaToken,
    maskedEmail: maskEmailAddress(user.email),
    expiresInSeconds,
    resendCooldownSeconds: Math.round(MFA_RESEND_COOLDOWN_MS / 1000),
  };
}

async function verifyAndConsumeMfaChallenge(params: {
  mfaToken: string;
  otp: string;
  expectedPurpose: MfaChallengePurpose;
  expectedUserId?: string;
}) {
  const decoded = verifyMfaChallengeToken(params.mfaToken);
  if (
    !decoded ||
    decoded.purpose !== params.expectedPurpose ||
    (params.expectedUserId && decoded.sub !== params.expectedUserId)
  ) {
    throw new ApiError(
      400,
      "Verification session is invalid or has expired. Please try again."
    );
  }

  await connectDb();

  const user = (await User.findById(decoded.sub).select(
    MFA_CHALLENGE_SELECT
  )) as MfaUserDoc | null;

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  if (user.is_active === false) {
    throw new ApiError(
      403,
      "Your account has been deactivated. Please contact support."
    );
  }

  if (isDemoUserEmail(user.email)) {
    throw new ApiError(403, "MFA cannot be done for this user");
  }

  if (params.expectedPurpose === "login" && !user.mfaEnabled) {
    throw new ApiError(
      400,
      "Two-factor authentication is not enabled for this account"
    );
  }

  if (
    !user.mfaChallengeIdHash ||
    !user.mfaOtpHash ||
    !user.mfaOtpExpiresAt ||
    user.mfaChallengePurpose !== params.expectedPurpose
  ) {
    throw new ApiError(
      400,
      "No active verification code found. Please request a new code."
    );
  }

  if (!verifyHashedValue(decoded.cid, user.mfaChallengeIdHash)) {
    throw new ApiError(
      400,
      "This verification session has expired or been replaced. Please request a new code."
    );
  }

  if (user.mfaOtpExpiresAt.getTime() <= Date.now()) {
    await clearUserMfaChallenge(user._id);
    throw new ApiError(
      400,
      "Verification code has expired. Please request a new one."
    );
  }

  const currentAttempts = user.mfaOtpAttempts ?? 0;
  if (currentAttempts >= MFA_MAX_ATTEMPTS) {
    await clearUserMfaChallenge(user._id);
    throw new ApiError(
      429,
      "Too many invalid verification attempts. Please start again."
    );
  }

  if (!verifyHashedValue(params.otp.trim(), user.mfaOtpHash)) {
    const updatedAfterFail = (await User.findOneAndUpdate(
      {
        _id: user._id,
        mfaChallengeIdHash: user.mfaChallengeIdHash,
      },
      { $inc: { mfaOtpAttempts: 1 } },
      { new: true }
    ).select("+mfaOtpAttempts")) as { mfaOtpAttempts?: number } | null;

    const attemptsNow = updatedAfterFail?.mfaOtpAttempts ?? currentAttempts + 1;
    if (attemptsNow >= MFA_MAX_ATTEMPTS) {
      await clearUserMfaChallenge(user._id);
      throw new ApiError(
        429,
        "Too many invalid verification attempts. Please start again."
      );
    }

    const remaining = MFA_MAX_ATTEMPTS - attemptsNow;
    throw new ApiError(
      400,
      `Invalid verification code. ${remaining} attempt${
        remaining === 1 ? "" : "s"
      } remaining.`
    );
  }

  const updateQuery =
    params.expectedPurpose === "setup"
      ? { $unset: MFA_UNSET_FIELDS, $set: { mfaEnabled: true } }
      : { $unset: MFA_UNSET_FIELDS };

  const consumedUser = await User.findOneAndUpdate(
    {
      _id: user._id,
      mfaChallengeIdHash: user.mfaChallengeIdHash,
      mfaOtpHash: user.mfaOtpHash,
      mfaChallengePurpose: params.expectedPurpose,
      mfaOtpExpiresAt: { $gt: new Date() },
    },
    updateQuery,
    { new: true }
  );

  if (!consumedUser) {
    throw new ApiError(
      400,
      "Verification code is invalid or has already been used."
    );
  }

  return {
    user: consumedUser,
    rememberMe: Boolean(decoded.rememberMe),
  };
}

export async function startLoginMfaChallenge(
  user: MfaUserDoc,
  rememberMe: boolean
): Promise<MfaChallengeResponse> {
  return issueMfaChallenge({
    user,
    purpose: "login",
    rememberMe,
    enforceCooldown: false,
  });
}

export async function verifyLoginMfaService(params: {
  mfaToken: string;
  otp: string;
}): Promise<{ status: "authenticated" }> {
  const { user, rememberMe } = await verifyAndConsumeMfaChallenge({
    mfaToken: params.mfaToken,
    otp: params.otp,
    expectedPurpose: "login",
  });

  await issueAuthSessionCookies(
    { _id: user._id, role: user.role },
    rememberMe
  );

  return { status: "authenticated" };
}

export async function resendLoginMfaService(
  mfaToken: string
): Promise<MfaChallengeResponse> {
  const decoded = verifyMfaChallengeToken(mfaToken);
  if (!decoded || decoded.purpose !== "login") {
    throw new ApiError(
      400,
      "Verification session is invalid or has expired. Please sign in again."
    );
  }

  await connectDb();
  const user = (await User.findById(decoded.sub).select(
    MFA_CHALLENGE_SELECT
  )) as MfaUserDoc | null;

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  if (isDemoUserEmail(user.email)) {
    throw new ApiError(403, "MFA cannot be done for this user");
  }

  if (!user.mfaEnabled) {
    throw new ApiError(
      400,
      "Two-factor authentication is not enabled for this account"
    );
  }

  if (
    !user.mfaChallengeIdHash ||
    user.mfaChallengePurpose !== "login" ||
    !verifyHashedValue(decoded.cid, user.mfaChallengeIdHash)
  ) {
    throw new ApiError(
      400,
      "Verification session has expired or been replaced. Please sign in again."
    );
  }

  return issueMfaChallenge({
    user,
    purpose: "login",
    rememberMe: Boolean(decoded.rememberMe),
    enforceCooldown: true,
  });
}

export async function initiateMfaSetupService(
  userId: string
): Promise<MfaChallengeResponse> {
  await connectDb();
  const user = (await User.findById(userId).select(
    MFA_CHALLENGE_SELECT
  )) as MfaUserDoc | null;

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  if (isDemoUserEmail(user.email)) {
    throw new ApiError(403, "MFA cannot be done for this user");
  }

  if (user.mfaEnabled) {
    throw new ApiError(400, "Two-factor authentication is already enabled");
  }

  return issueMfaChallenge({
    user,
    purpose: "setup",
    enforceCooldown: true,
  });
}

export async function verifyMfaSetupService(
  userId: string,
  params: { mfaToken: string; otp: string }
): Promise<{ mfaEnabled: true }> {
  await verifyAndConsumeMfaChallenge({
    mfaToken: params.mfaToken,
    otp: params.otp,
    expectedPurpose: "setup",
    expectedUserId: userId,
  });

  return { mfaEnabled: true };
}

export async function disableMfaService(
  userId: string
): Promise<{ mfaEnabled: false }> {
  await connectDb();
  const user = await User.findById(userId).select("email mfaEnabled");

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  if (isDemoUserEmail(user.email)) {
    throw new ApiError(403, "MFA cannot be done for this user");
  }

  await User.updateOne(
    { _id: user._id },
    {
      $set: { mfaEnabled: false },
      $unset: MFA_UNSET_FIELDS,
    }
  );

  return { mfaEnabled: false };
}
