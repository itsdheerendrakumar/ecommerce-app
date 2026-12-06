import { asyncHandler } from "@/lib/api-async-handler";
import { apiResponse } from "@/lib/api-response";
import { validateToken } from "@/lib/validateToken";
import { initiateMfaSetupService } from "@/services/mfa";

export const POST = asyncHandler(async () => {
  const decoded = await validateToken();
  const result = await initiateMfaSetupService(decoded._id);

  return Response.json(
    apiResponse("Verification code sent to your email", result),
    { status: 200 }
  );
});
