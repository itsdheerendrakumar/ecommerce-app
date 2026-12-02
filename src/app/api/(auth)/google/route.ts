import { asyncHandler } from "@/lib/api-async-handler";
import ApiError from "@/lib/api-error";
import { apiResponse } from "@/lib/api-response";
import { googleAuthCodeSchema } from "@/lib/validations/auth";
import { authenticateWithGoogleCode } from "@/services/google-auth";

export const POST = asyncHandler(async (request: Request) => {
  const body = await request.json();
  const parsed = googleAuthCodeSchema.safeParse(body);
  if (!parsed.success) {
    const firstError = parsed.error.issues[0]?.message || "Invalid Google auth payload";
    throw new ApiError(400, firstError);
  }

  const result = await authenticateWithGoogleCode(parsed.data);
  const message =
    result.status === "authenticated"
      ? "Signed in with Google successfully"
      : "Additional profile details required to complete signup";

  return Response.json(apiResponse(message, result), { status: 200 });
});
