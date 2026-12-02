import { asyncHandler } from "@/lib/api-async-handler";
import ApiError from "@/lib/api-error";
import { apiResponse } from "@/lib/api-response";
import { googleCompleteSignupSchema } from "@/lib/validations/auth";
import { completeGoogleSignup } from "@/services/google-auth";

export const POST = asyncHandler(async (request: Request) => {
  const body = await request.json();
  const parsed = googleCompleteSignupSchema.safeParse(body);
  if (!parsed.success) {
    const firstError =
      parsed.error.issues[0]?.message || "Invalid profile completion details";
    throw new ApiError(400, firstError);
  }

  const result = await completeGoogleSignup(parsed.data);

  return Response.json(
    apiResponse("Account created with Google successfully", result),
    { status: 201 }
  );
});
