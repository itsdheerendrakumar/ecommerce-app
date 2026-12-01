import "server-only";
import { asyncHandler } from "@/lib/api-async-handler";
import ApiError from "@/lib/api-error";
import { apiResponse } from "@/lib/api-response";
import { validateRoleToken } from "@/lib/validateToken";
import { customerAddressSchema } from "@/lib/validations/address";
import {
  createCustomerAddressService,
  getCustomerAddressesService,
} from "@/services/customer-address.service";

export const GET = asyncHandler(async () => {
  const user = await validateRoleToken(
    "customer",
    "Unauthorized: Customer access required"
  );
  const addresses = await getCustomerAddressesService(user._id);

  return Response.json(
    apiResponse("Saved addresses retrieved successfully", addresses),
    { status: 200 }
  );
});

export const POST = asyncHandler(async (request: Request) => {
  const user = await validateRoleToken(
    "customer",
    "Unauthorized: Customer access required"
  );
  const body = await request.json().catch(() => null);
  const parsed = customerAddressSchema.safeParse(body);

  if (!parsed.success) {
    throw new ApiError(
      400,
      parsed.error.issues[0]?.message || "Invalid address payload"
    );
  }

  const result = await createCustomerAddressService(user._id, parsed.data);
  return Response.json(apiResponse("Address saved successfully", result), {
    status: 201,
  });
});
