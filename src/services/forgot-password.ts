import "server-only";
import crypto from "node:crypto";
import { connectDb } from "@/lib/db";
import User from "@/models/user.model";
import ApiError from "@/lib/api-error";
import { hashPassword } from "@/lib/bycrypt";
import { sendPasswordResetEmail } from "@/lib/resend";
import { LOGIN_PAGE_TEST_USER_EMAILS } from "@/services/common/changePassword";

const RESET_TOKEN_TTL_MS = 15 * 60 * 1000;
const RESET_RESEND_COOLDOWN_MS = 60 * 1000;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hashResetToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export async function requestPasswordReset(email: string): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || LOGIN_PAGE_TEST_USER_EMAILS.has(normalizedEmail)) {
    return;
  }

  await connectDb();

  const user = await User.findOne({
    $or: [
      { email: normalizedEmail },
      { email: { $regex: new RegExp(`^${escapeRegExp(normalizedEmail)}$`, "i") } },
    ],
  }).select("+resetPasswordTokenHash +resetPasswordExpiresAt");

  if (!user || user.is_active === false || !user.email) {
    return;
  }

  if (user.resetPasswordExpiresAt) {
    const lastSentAt = user.resetPasswordExpiresAt.getTime() - RESET_TOKEN_TTL_MS;
    if (lastSentAt > 0 && Date.now() - lastSentAt < RESET_RESEND_COOLDOWN_MS) {
      return;
    }
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  user.resetPasswordTokenHash = hashResetToken(rawToken);
  user.resetPasswordExpiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);
  await user.save();

  try {
    await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      token: rawToken,
      expiresInMinutes: RESET_TOKEN_TTL_MS / 60_000,
    });
  } catch (error) {
    user.resetPasswordTokenHash = undefined;
    user.resetPasswordExpiresAt = undefined;
    await user.save();
    throw error;
  }
}

export async function verifyResetToken(rawToken: string): Promise<boolean> {
  const trimmed = rawToken.trim();
  if (!/^[a-f0-9]{64}$/i.test(trimmed)) {
    return false;
  }

  await connectDb();

  const user = await User.findOne({
    resetPasswordTokenHash: hashResetToken(trimmed),
    resetPasswordExpiresAt: { $gt: new Date() },
    is_active: { $ne: false },
  })
    .select("_id email")
    .lean();

  if (!user?.email) {
    return false;
  }

  return !LOGIN_PAGE_TEST_USER_EMAILS.has(user.email.trim().toLowerCase());
}

export async function resetPasswordWithToken(
  rawToken: string,
  newPassword: string
): Promise<void> {
  const trimmed = rawToken.trim();
  if (!/^[a-f0-9]{64}$/i.test(trimmed)) {
    throw new ApiError(400, "Reset link is invalid or has expired");
  }

  await connectDb();

  const tokenHash = hashResetToken(trimmed);
  const candidate = await User.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
  })
    .select("_id email is_active")
    .lean();

  if (!candidate) {
    throw new ApiError(400, "Reset link is invalid or has expired");
  }

  if (candidate.is_active === false) {
    throw new ApiError(403, "Your account has been deactivated. Please contact support.");
  }

  const normalizedEmail =
    typeof candidate.email === "string" ? candidate.email.trim().toLowerCase() : "";
  if (LOGIN_PAGE_TEST_USER_EMAILS.has(normalizedEmail)) {
    throw new ApiError(403, "Password cannot be changed for this user");
  }

  const hashedPassword = await hashPassword(newPassword);

  const updatedUser = await User.findOneAndUpdate(
    {
      _id: candidate._id,
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpiresAt: { $gt: new Date() },
    },
    {
      $set: { password: hashedPassword },
      $unset: { resetPasswordTokenHash: 1, resetPasswordExpiresAt: 1 },
    },
    { new: true }
  );

  if (!updatedUser) {
    throw new ApiError(400, "Reset link is invalid or has expired");
  }
}
