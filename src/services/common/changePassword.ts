import "server-only";
import { connectDb } from "@/lib/db";
import User from "@/models/user.model";
import ApiError from "@/lib/api-error";
import { comparePassword, hashPassword } from "@/lib/bycrypt";

export const LOGIN_PAGE_TEST_USER_EMAILS = new Set([
  "testadmin1@yopmail.com",
  "testcustomer1@yopmail.com",
  "testdeliverpartner@yopmail.com",
]);

export interface ChangePasswordServiceParams {
  currentPassword: string;
  newPassword: string;
}

export async function changePasswordService(
  userId: string,
  params: ChangePasswordServiceParams
) {
  const { currentPassword, newPassword } = params;

  if (!currentPassword || !newPassword) {
    throw new ApiError(400, "Current password and new password are required");
  }

  if (currentPassword === newPassword) {
    throw new ApiError(400, "New password must be different from current password");
  }

  await connectDb();

  const user = await User.findById(userId).select("+password");
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const normalizedEmail =
    typeof user.email === "string" ? user.email.trim().toLowerCase() : "";
  if (LOGIN_PAGE_TEST_USER_EMAILS.has(normalizedEmail)) {
    throw new ApiError(403, "Passord cannot be changed for this user");
  }

  if (!user.password) {
    throw new ApiError(400, "Password is not configured for this account");
  }

  const isMatched = await comparePassword(user.password, currentPassword);
  if (!isMatched) {
    throw new ApiError(400, "Current password is incorrect");
  }

  const hashedPassword = await hashPassword(newPassword);
  user.password = hashedPassword;
  await user.save();

  return { success: true };
}

