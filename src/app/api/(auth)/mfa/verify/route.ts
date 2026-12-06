import { asyncHandler } from "@/lib/api-async-handler";
import { apiResponse } from "@/lib/api-response";
import { parseJsonBody } from "@/lib/auth-session";
import { mfaVerifySchema } from "@/lib/validations/mfa";
import { verifyLoginMfaService } from "@/services/mfa";

export const POST = asyncHandler(async (request: Request) => {
  const payload = await parseJsonBody(
    request,
    mfaVerifySchema,
    "Invalid verification code payload"
  );
  const result = await verifyLoginMfaService(payload);

  return Response.json(apiResponse("Logged in successfully", result), {
    status: 200,
  });
});
