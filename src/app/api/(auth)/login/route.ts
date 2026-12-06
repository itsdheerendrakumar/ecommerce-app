import { asyncHandler } from "@/lib/api-async-handler";
import { apiResponse } from "@/lib/api-response";
import { parseJsonBody } from "@/lib/auth-session";
import { loginSchema } from "@/lib/validations/auth";
import { login } from "@/services/login";

export const POST = asyncHandler(async (request: Request) => {
  const validatedBody = await parseJsonBody(
    request,
    loginSchema,
    "Invalid login credentials"
  );
  const result = await login(validatedBody);
  const message =
    result.status === "mfa_required"
      ? "Verification code sent to your email"
      : "Logged in successfully";

  return Response.json(apiResponse(message, result), { status: 200 });
});
