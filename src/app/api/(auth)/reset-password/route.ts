import { cookies } from "next/headers";
import { asyncHandler } from "@/lib/api-async-handler";
import { apiResponse } from "@/lib/api-response";
import ApiError from "@/lib/api-error";
import { resetPasswordApiSchema } from "@/lib/validations/auth";
import { resetPasswordWithToken } from "@/services/forgot-password";

export const POST = asyncHandler(async (request: Request) => {
  const body = await request.json();
  const parsed = resetPasswordApiSchema.safeParse(body);

  if (!parsed.success) {
    const firstError = parsed.error.issues[0]?.message || "Invalid reset password data";
    throw new ApiError(400, firstError);
  }

  await resetPasswordWithToken(parsed.data.token, parsed.data.newPassword);

  const cookieStore = await cookies();
  cookieStore.delete("access_token");
  cookieStore.delete("refresh_token");

  return Response.json(
    apiResponse("Password has been reset successfully. Please sign in."),
    { status: 200 }
  );
});
