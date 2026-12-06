import { asyncHandler } from "@/lib/api-async-handler";
import { apiResponse } from "@/lib/api-response";
import { parseJsonBody } from "@/lib/auth-session";
import { mfaResendSchema } from "@/lib/validations/mfa";
import { resendLoginMfaService } from "@/services/mfa";

export const POST = asyncHandler(async (request: Request) => {
  const payload = await parseJsonBody(
    request,
    mfaResendSchema,
    "Invalid resend verification request"
  );
  const result = await resendLoginMfaService(payload.mfaToken);

  return Response.json(
    apiResponse("A new verification code has been sent to your email", result),
    { status: 200 }
  );
});
