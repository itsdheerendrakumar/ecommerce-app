import "server-only";
import type { NextRequest } from "next/server";
import { asyncHandler } from "@/lib/api-async-handler";
import ApiError from "@/lib/api-error";
import { apiResponse } from "@/lib/api-response";
import { validateRoleToken } from "@/lib/validateToken";
import { updateCustomerAddressSchema } from "@/lib/validations/address";
import {
  deleteCustomerAddressService,
  updateCustomerAddressService,
} from "@/services/customer-address.service";

export const PATCH = asyncHandler(
  async (
    request: NextRequest,
    context: { params: Promise<Record<string, string>> }
  ) => {
    const user = await validateRoleToken(
      "customer",
      "Unauthorized: Customer access required"
    );
    const { addressId } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = updateCustomerAddressSchema.safeParse(body);

    if (!parsed.success) {
      throw new ApiError(
        400,
        parsed.error.issues[0]?.message || "Invalid address update payload"
      );
    }

    const result = await updateCustomerAddressService(
      user._id,
      addressId,
      parsed.data
    );
    return Response.json(apiResponse("Address updated successfully", result), {
      status: 200,
    });
  }
);

export const DELETE = asyncHandler(
  async (
    _request: NextRequest,
    context: { params: Promise<Record<string, string>> }
  ) => {
    const user = await validateRoleToken(
      "customer",
      "Unauthorized: Customer access required"
    );
    const { addressId } = await context.params;
    const result = await deleteCustomerAddressService(user._id, addressId);

    return Response.json(apiResponse("Address removed successfully", result), {
      status: 200,
    });
  }
);
