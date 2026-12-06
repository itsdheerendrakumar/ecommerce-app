import { asyncHandler } from "@/lib/api-async-handler";
import { apiResponse } from "@/lib/api-response";
import { parseJsonBody } from "@/lib/auth-session";
import { validateToken } from "@/lib/validateToken";
import { mfaVerifySchema } from "@/lib/validations/mfa";
import { verifyMfaSetupService } from "@/services/mfa";

export const POST = asyncHandler(async (request: Request) => {
  const decoded = await validateToken();
  const payload = await parseJsonBody(
    request,
    mfaVerifySchema,
    "Invalid verification code payload"
  );
  const result = await verifyMfaSetupService(decoded._id, payload);

  return Response.json(
    apiResponse("Two-factor authentication enabled successfully", result),
    { status: 200 }
  );
});
