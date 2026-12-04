import "server-only";
import type { NextRequest } from "next/server";
import { asyncHandler } from "@/lib/api-async-handler";
import ApiError from "@/lib/api-error";
import { apiResponse } from "@/lib/api-response";
import { validateRoleToken } from "@/lib/validateToken";
import { refundOrderSchema } from "@/lib/validations/admin-order";
import { refundAdminOrderService } from "@/services/admin/order.service";

/**
 * Controller: Allows an admin to issue or retry a full or partial Stripe refund.
 */
export const POST = asyncHandler(
  async (
    request: NextRequest,
    context: { params: Promise<Record<string, string>> }
  ) => {
    await validateRoleToken("admin", "Unauthorized: Admin access required");

    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));
    const parsed = refundOrderSchema.safeParse(body);

    if (!parsed.success) {
      throw new ApiError(
        400,
        parsed.error.issues[0]?.message || "Invalid refund payload"
      );
    }

    const result = await refundAdminOrderService(id, parsed.data);

    const message =
      result.refundStatus === "pending"
        ? "Stripe refund initiated and awaiting bank settlement."
        : "Stripe refund processed successfully.";

    return Response.json(apiResponse(message, result.order), { status: 200 });
  }
);
