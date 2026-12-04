import "server-only";
import mongoose from "mongoose";
import { connectDb } from "@/lib/db";
import ApiError from "@/lib/api-error";
import Order from "@/models/order.model";
import PaymentTransaction from "@/models/payment.model";
import {
  cancelOrderWithRefundService,
  type CancelOrderResult,
} from "@/services/order-refund.service";

/**
 * Service to fetch all historical orders for a given customer account,
 * enriched with non-sensitive Stripe payment and refund ledger details.
 */
export async function getCustomerOrdersService(userId: string) {
  await connectDb();

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(400, "Invalid user ID format");
  }

  const userObjectId = new mongoose.Types.ObjectId(userId);
  const orders = await Order.find({ user_id: userObjectId })
    .sort({ createdAt: -1 })
    .lean();

  if (orders.length === 0) {
    return [];
  }

  const orderIds = orders.map((order) => order._id);
  const transactions = await PaymentTransaction.find({
    order_id: { $in: orderIds },
  })
    .select("order_id card_details receipt_url refunds amount_received status")
    .lean();

  const paymentByOrderId = new Map(
    transactions.map((tx) => [
      tx.order_id.toString(),
      {
        status: tx.status,
        amount_received: tx.amount_received,
        card_details: tx.card_details,
        receipt_url: tx.receipt_url,
        refunds: (tx.refunds || []).map((refund) => ({
          stripe_refund_id: refund.stripe_refund_id,
          amount: refund.amount,
          currency: refund.currency,
          status: refund.status,
          reason: refund.reason,
          note: refund.note,
          created_at: refund.created_at,
        })),
      },
    ])
  );

  return orders.map((order) => ({
    ...order,
    payment: paymentByOrderId.get(order._id.toString()) ?? null,
  }));
}

/**
 * Allows an authenticated customer to cancel their own pre-shipment order
 * and automatically triggers Stripe PaymentIntent cancellation or refund.
 */
export async function cancelCustomerOrderService(
  userId: string,
  orderId: string,
  cancelReason: string
): Promise<CancelOrderResult> {
  return cancelOrderWithRefundService({
    orderId,
    actor: "customer",
    actorUserId: userId,
    cancelReason,
  });
}
