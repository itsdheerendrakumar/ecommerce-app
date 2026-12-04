import "server-only";
import type { NextRequest } from "next/server";
import { asyncHandler } from "@/lib/api-async-handler";
import ApiError from "@/lib/api-error";
import { apiResponse } from "@/lib/api-response";
import { validateRoleToken } from "@/lib/validateToken";
import { cancelCustomerOrderSchema } from "@/lib/validations/order";
import { cancelCustomerOrderService } from "@/services/order.service";

/**
 * Controller: Allows a customer to cancel their own pre-shipment order
 * and automatically voids or refunds the linked Stripe PaymentIntent.
 */
export const POST = asyncHandler(
  async (
    request: NextRequest,
    context: { params: Promise<Record<string, string>> }
  ) => {
    const user = await validateRoleToken(
      "customer",
      "Unauthorized: Customer access required"
    );

    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = cancelCustomerOrderSchema.safeParse(body);

    if (!parsed.success) {
      throw new ApiError(
        400,
        parsed.error.issues[0]?.message || "Invalid cancellation payload"
      );
    }

    const result = await cancelCustomerOrderService(
      user._id,
      id,
      parsed.data.cancel_reason
    );

    let message = "Order cancelled successfully.";
    if (result.refundStatus === "succeeded") {
      message =
        "Order cancelled and full Stripe refund issued to your original payment method.";
    } else if (result.refundStatus === "pending") {
      message =
        "Order cancelled and Stripe refund initiated. Bank settlement may take 5–7 business days.";
    } else if (result.refundStatus === "failed") {
      message =
        "Order cancelled, but automatic Stripe refund encountered a delay. Our support team has been alerted.";
    } else if (result.order.payment_status === "cancelled") {
      message = "Order cancelled and pending Stripe payment session voided.";
    }

    return Response.json(apiResponse(message, result.order), { status: 200 });
  }
);
