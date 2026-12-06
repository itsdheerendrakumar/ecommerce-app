import { asyncHandler } from "@/lib/api-async-handler";
import { apiResponse } from "@/lib/api-response";
import { validateToken } from "@/lib/validateToken";
import { disableMfaService } from "@/services/mfa";

export const POST = asyncHandler(async () => {
  const decoded = await validateToken();
  const result = await disableMfaService(decoded._id);

  return Response.json(
    apiResponse("Two-factor authentication disabled", result),
    { status: 200 }
  );
});
