import { asyncHandler } from "@/lib/api-async-handler";
import { apiResponse } from "@/lib/api-response";
import ApiError from "@/lib/api-error";
import { forgotPasswordSchema } from "@/lib/validations/auth";
import { requestPasswordReset } from "@/services/forgot-password";

export const POST = asyncHandler(async (request: Request) => {
  const body = await request.json();
  const parsed = forgotPasswordSchema.safeParse(body);

  if (!parsed.success) {
    const firstError = parsed.error.issues[0]?.message || "Invalid email address";
    throw new ApiError(400, firstError);
  }

  await requestPasswordReset(parsed.data.email);

  return Response.json(
    apiResponse(
      "If an account with that email exists, we've sent a password reset link."
    ),
    { status: 200 }
  );
});
