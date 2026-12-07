import "server-only";
import mongoose from "mongoose";
import Stripe from "stripe";
import { connectDb } from "@/lib/db";
import ApiError from "@/lib/api-error";
import { formatInrAmount } from "@/lib/order-status-ui";
import stripe from "@/lib/stripe";
import Order, {
  type CancelledBy,
  type IOrder,
  type OrderStatus,
  type PaymentStatus,
  type RefundStatus,
} from "@/models/order.model";
import PaymentTransaction, {
  type ICardDetails,
  type IPaymentTransaction,
  type IStripeRefund,
  type RefundInitiator,
} from "@/models/payment.model";
import Product from "@/models/product.model";
import { syncDeliveryPartnerDutyStatus } from "@/services/delivery/rider-state.service";
import {
  createNotificationService,
  dismissEntityNotificationsForRecipientService,
  notifyAdminsService,
} from "@/services/notification.service";
import { revalidatePublicCatalog } from "@/services/public-product.service";

const CANCELLABLE_STATUSES: Record<"customer" | "admin", OrderStatus[]> = {
  customer: ["pending", "confirmed", "processing"],
  admin: ["pending", "confirmed", "processing", "shipped", "out_for_delivery"],
};

const toPaise = (inr: number) => Math.round(Number(inr || 0) * 100);
const toInr = (paise: number) => Number((paise / 100).toFixed(2));
const stripeCode = (err: unknown) =>
  typeof err === "object" && err !== null ? (err as { code?: string }).code : undefined;

export interface IssueStripeRefundOptions {
  orderId: string;
  amountInInr?: number;
  initiatedBy: RefundInitiator;
  reason?: string;
  markReturned?: boolean;
  throwOnStripeError?: boolean;
  sendNotification?: boolean;
}

export interface IssueStripeRefundResult {
  order: IOrder;
  refundStatus: RefundStatus;
  refundedAmount: number;
  errorMessage?: string;
}

export interface CancelOrderOptions {
  orderId: string;
  actor: "customer" | "admin";
  actorUserId?: string;
  cancelReason?: string;
}

export interface CancelOrderResult {
  order: IOrder;
  refundStatus: RefundStatus;
  refundErrorMessage?: string;
}

interface ComputedRefundState {
  paymentStatus: PaymentStatus;
  refundStatus: RefundStatus;
  refundedAmount: number;
  refundedAt?: Date;
  refundFailureReason?: string;
  isFullRefund: boolean;
  remainingRefundablePaise: number;
}

export function extractChargeDetails(
  latestCharge: string | Stripe.Charge | null | undefined
): { chargeId?: string; receiptUrl?: string; cardDetails?: ICardDetails } {
  if (!latestCharge || typeof latestCharge !== "object") return {};
  const card = latestCharge.payment_method_details?.card;
  return {
    chargeId: latestCharge.id,
    receiptUrl: latestCharge.receipt_url || undefined,
    cardDetails: card
      ? {
          brand: card.brand || undefined,
          last4: card.last4 || undefined,
          exp_month: card.exp_month || undefined,
          exp_year: card.exp_year || undefined,
          funding: card.funding || undefined,
        }
      : undefined,
  };
}

export function computeRefundState(params: {
  totalCollectedPaise: number;
  priorPaymentStatus: PaymentStatus;
  refunds: IStripeRefund[];
  existingRefundedAt?: Date;
}): ComputedRefundState {
  const { totalCollectedPaise, priorPaymentStatus, refunds, existingRefundedAt } = params;
  const sorted = [...refunds].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );

  let succeededPaise = 0;
  let pendingPaise = 0;
  let latestSucceededAt = existingRefundedAt;
  let latestFailed: IStripeRefund | undefined;

  for (const r of sorted) {
    const paise = toPaise(r.amount);
    if (r.status === "succeeded") {
      succeededPaise += paise;
      const dt = new Date(r.created_at);
      if (!latestSucceededAt || dt > latestSucceededAt) latestSucceededAt = dt;
    } else if (r.status === "pending" || r.status === "requires_action") {
      pendingPaise += paise;
    } else if (r.status === "failed") {
      latestFailed = r;
    }
  }

  const remainingRefundablePaise = Math.max(
    0,
    totalCollectedPaise - succeededPaise - pendingPaise
  );
  const isFullRefund = totalCollectedPaise > 0 && succeededPaise >= totalCollectedPaise;
  const latest = sorted[sorted.length - 1];

  if (isFullRefund) {
    return {
      paymentStatus: "refunded",
      refundStatus: "succeeded",
      refundedAmount: toInr(succeededPaise),
      refundedAt: latestSucceededAt || new Date(),
      isFullRefund: true,
      remainingRefundablePaise: 0,
    };
  }

  if (pendingPaise > 0) {
    return {
      paymentStatus: "refund_pending",
      refundStatus: "pending",
      refundedAmount: toInr(succeededPaise),
      refundedAt: latestSucceededAt,
      isFullRefund: false,
      remainingRefundablePaise,
    };
  }

  if (succeededPaise > 0) {
    const latestFailedAttempt = latest?.status === "failed";
    return {
      paymentStatus: "partially_refunded",
      refundStatus: latestFailedAttempt ? "failed" : "succeeded",
      refundedAmount: toInr(succeededPaise),
      refundedAt: latestSucceededAt || new Date(),
      refundFailureReason: latestFailedAttempt
        ? latest.failure_reason || "Refund attempt failed"
        : undefined,
      isFullRefund: false,
      remainingRefundablePaise,
    };
  }

  if (latestFailed) {
    return {
      paymentStatus:
        priorPaymentStatus === "pending" || priorPaymentStatus === "failed"
          ? priorPaymentStatus
          : "paid",
      refundStatus: "failed",
      refundedAmount: 0,
      refundFailureReason: latestFailed.failure_reason || "Stripe refund failed",
      isFullRefund: false,
      remainingRefundablePaise: totalCollectedPaise,
    };
  }

  return {
    paymentStatus: priorPaymentStatus,
    refundStatus: "none",
    refundedAmount: 0,
    isFullRefund: false,
    remainingRefundablePaise: totalCollectedPaise,
  };
}

export async function syncStripeRefundsIntoDb(params: {
  orderId: string;
  stripeRefunds: Stripe.Refund[];
  initiatedBy?: RefundInitiator;
  note?: string;
}) {
  const { orderId, stripeRefunds, initiatedBy, note } = params;

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const freshOrder = await Order.findById(orderId);
    if (!freshOrder) {
      throw new ApiError(404, "Order not found during refund sync");
    }

    const previousRefundStatus = freshOrder.refund_status;
    const previousRefundedAmount = freshOrder.refunded_amount || 0;
    const freshTx = await PaymentTransaction.findOne({ order_id: freshOrder._id });

    const refundMap = new Map<string, IStripeRefund>(
      (freshTx?.refunds ?? []).map((r) => [
        r.stripe_refund_id,
        {
          stripe_refund_id: r.stripe_refund_id,
          amount: r.amount,
          currency: r.currency,
          status: r.status,
          reason: r.reason,
          note: r.note,
          failure_reason: r.failure_reason,
          initiated_by: r.initiated_by,
          created_at: r.created_at,
        },
      ])
    );

    for (const sr of stripeRefunds) {
      const prev = refundMap.get(sr.id);
      refundMap.set(sr.id, {
        stripe_refund_id: sr.id,
        amount: toInr(sr.amount),
        currency: sr.currency || freshOrder.currency || "inr",
        status: sr.status || "succeeded",
        reason: sr.reason || prev?.reason,
        note: note || prev?.note || sr.metadata?.cancel_reason || undefined,
        failure_reason: sr.failure_reason || undefined,
        initiated_by:
          prev?.initiated_by ||
          initiatedBy ||
          (sr.metadata?.initiated_by as RefundInitiator | undefined),
        created_at: prev?.created_at || new Date(sr.created * 1000),
      });
    }

    const mergedRefunds = Array.from(refundMap.values()).sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );

    if (freshTx) {
      const txFilter =
        freshTx.__v !== undefined
          ? { _id: freshTx._id, __v: freshTx.__v }
          : { _id: freshTx._id };
      const updatedTx = await PaymentTransaction.findOneAndUpdate(
        txFilter,
        {
          $set: {
            refunds: mergedRefunds,
            ...(freshTx.status !== "succeeded" && freshTx.amount_received > 0
              ? { status: "succeeded" }
              : {}),
          },
          $inc: { __v: 1 },
        },
        { new: true }
      );
      if (!updatedTx) continue;
    }

    const collectedInr =
      freshTx && freshTx.amount_received > 0
        ? freshTx.amount_received
        : freshOrder.pricing.total_amount;

    const state = computeRefundState({
      totalCollectedPaise: toPaise(collectedInr),
      priorPaymentStatus: freshOrder.payment_status,
      refunds: mergedRefunds,
      existingRefundedAt: freshOrder.refunded_at,
    });

    const orderSet: Record<string, unknown> = {
      payment_status: state.paymentStatus,
      refund_status: state.refundStatus,
      refunded_amount: state.refundedAmount,
      ...(state.refundedAt ? { refunded_at: state.refundedAt } : {}),
      // Keep cancelled orders as "cancelled"; only transition delivered orders to "returned".
      ...(state.isFullRefund && freshOrder.order_status === "delivered"
        ? { order_status: "returned" }
        : {}),
      ...(state.refundFailureReason
        ? { refund_failure_reason: state.refundFailureReason }
        : {}),
    };

    const orderFilter =
      freshOrder.__v !== undefined
        ? { _id: freshOrder._id, __v: freshOrder.__v }
        : { _id: freshOrder._id };

    const updatedOrder = await Order.findOneAndUpdate(
      orderFilter,
      {
        $set: orderSet,
        ...(!state.refundFailureReason
          ? { $unset: { refund_failure_reason: 1 } }
          : {}),
        $inc: { __v: 1 },
      },
      { new: true }
    );

    if (!updatedOrder) continue;

    return {
      order: updatedOrder,
      state,
      previousRefundStatus,
      previousRefundedAmount,
    };
  }

  throw new ApiError(409, "Concurrent refund update detected. Please retry.");
}

export async function restoreOrderInventoryStock(items: IOrder["items"]): Promise<void> {
  if (!items || items.length === 0) return;
  await Product.bulkWrite(
    items.map((item) => ({
      updateOne: {
        filter: { _id: item.product_id },
        update: { $inc: { stock: item.quantity } },
      },
    }))
  );
  revalidatePublicCatalog(items.map((item) => item.product_id.toString()));
}

async function resolveCapturedPayment(
  order: IOrder,
  paymentTx: IPaymentTransaction | null
) {
  if (!order.stripe_payment_intent_id) {
    return { paymentTx, totalCollectedPaise: 0 };
  }

  const alreadyPaid =
    Boolean(order.paid_at) ||
    ["paid", "refund_pending", "refunded", "partially_refunded"].includes(
      order.payment_status
    ) ||
    Boolean(paymentTx && paymentTx.amount_received > 0);

  if (alreadyPaid) {
    const inr =
      paymentTx && paymentTx.amount_received > 0
        ? paymentTx.amount_received
        : order.pricing.total_amount;
    return { paymentTx, totalCollectedPaise: toPaise(inr) };
  }

  const pi = await stripe.paymentIntents.retrieve(order.stripe_payment_intent_id, {
    expand: ["latest_charge"],
  });
  const capturedPaise = pi.amount_received || (pi.status === "succeeded" ? pi.amount : 0);
  if (pi.status !== "succeeded" && capturedPaise <= 0) {
    return { paymentTx, totalCollectedPaise: 0 };
  }

  const { chargeId, receiptUrl, cardDetails } = extractChargeDetails(pi.latest_charge);
  const nextPaymentStatus =
    order.payment_status === "pending" || order.payment_status === "cancelled"
      ? "paid"
      : order.payment_status;

  await Order.updateOne(
    { _id: order._id, paid_at: null },
    { $set: { paid_at: new Date(), payment_status: nextPaymentStatus } }
  );
  order.paid_at = order.paid_at || new Date();
  order.payment_status = nextPaymentStatus;

  const updatedTx = await PaymentTransaction.findOneAndUpdate(
    { stripe_payment_intent_id: pi.id },
    {
      status: "succeeded",
      amount_received: toInr(capturedPaise),
      ...(chargeId ? { stripe_charge_id: chargeId } : {}),
      ...(receiptUrl ? { receipt_url: receiptUrl } : {}),
      ...(cardDetails ? { card_details: cardDetails } : {}),
    },
    { new: true }
  );

  return { paymentTx: updatedTx || paymentTx, totalCollectedPaise: capturedPaise };
}

export async function issueStripeRefundForOrderService(
  options: IssueStripeRefundOptions
): Promise<IssueStripeRefundResult> {
  await connectDb();
  const {
    orderId,
    amountInInr,
    initiatedBy,
    reason,
    markReturned = false,
    throwOnStripeError = true,
    sendNotification = true,
  } = options;

  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw new ApiError(400, "Invalid Order ID format");
  }

  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, "Order not found");
  if (order.payment_method !== "stripe" || !order.stripe_payment_intent_id) {
    throw new ApiError(400, "Missing Stripe PaymentIntent reference on this order.");
  }

  const initialTx = await PaymentTransaction.findOne({ order_id: order._id });
  const { paymentTx, totalCollectedPaise } = await resolveCapturedPayment(order, initialTx);
  if (totalCollectedPaise <= 0) {
    throw new ApiError(
      400,
      `Order #${order.order_number} has no captured Stripe payment to refund.`
    );
  }

  const existingRefunds = paymentTx?.refunds ?? [];
  const currentState = computeRefundState({
    totalCollectedPaise,
    priorPaymentStatus: order.payment_status,
    refunds: existingRefunds,
    existingRefundedAt: order.refunded_at,
  });

  if (currentState.remainingRefundablePaise <= 0) {
    if (throwOnStripeError) {
      throw new ApiError(
        400,
        currentState.refundStatus === "pending"
          ? "A full refund is already in progress on Stripe."
          : "This order has already been fully refunded."
      );
    }
    return {
      order,
      refundStatus: currentState.refundStatus,
      refundedAmount: currentState.refundedAmount,
    };
  }

  const targetPaise =
    amountInInr !== undefined
      ? toPaise(amountInInr)
      : currentState.remainingRefundablePaise;

  if (targetPaise <= 0) {
    throw new ApiError(400, "Refund amount must be greater than ₹0.");
  }
  if (targetPaise > currentState.remainingRefundablePaise) {
    throw new ApiError(
      400,
      `Refund amount (${formatInrAmount(toInr(targetPaise))}) exceeds refundable balance (${formatInrAmount(
        toInr(currentState.remainingRefundablePaise)
      )}).`
    );
  }

  const prevRefundStatus = order.refund_status;
  const lockTs = order.updatedAt ? order.updatedAt.getTime() : Date.now();
  const lockedOrder = await Order.findOneAndUpdate(
    { _id: order._id, refund_status: { $ne: "pending" } },
    { $set: { refund_status: "pending" }, $unset: { refund_failure_reason: 1 } },
    { new: true }
  );

  if (!lockedOrder) {
    throw new ApiError(409, "A refund is already in progress for this order.");
  }

  const lowerReason = (reason || lockedOrder.cancel_reason || "").toLowerCase();
  const stripeReason: Stripe.RefundCreateParams.Reason = lowerReason.includes("duplicate")
    ? "duplicate"
    : lowerReason.includes("fraud")
      ? "fraudulent"
      : "requested_by_customer";

  try {
    const stripeRefund = await stripe.refunds.create(
      {
        payment_intent: lockedOrder.stripe_payment_intent_id,
        amount: targetPaise,
        reason: stripeReason,
        metadata: {
          order_id: String(lockedOrder._id),
          order_number: lockedOrder.order_number,
          initiated_by: initiatedBy,
          cancel_reason: (reason || lockedOrder.cancel_reason || "").slice(0, 450),
        },
      },
      {
        idempotencyKey: `refund-${lockedOrder._id}-${existingRefunds.length}-${targetPaise}-${lockTs}`,
      }
    );

    const {
      order: syncedOrder,
      state,
      previousRefundStatus,
      previousRefundedAmount,
    } = await syncStripeRefundsIntoDb({
      orderId: String(lockedOrder._id),
      stripeRefunds: [stripeRefund],
      initiatedBy,
      note: reason,
    });

    let finalSyncedOrder = syncedOrder;
    if (markReturned && syncedOrder.order_status === "delivered") {
      const returnedOrder = await Order.findOneAndUpdate(
        { _id: syncedOrder._id, order_status: "delivered" },
        { $set: { order_status: "returned" }, $inc: { __v: 1 } },
        { new: true }
      );
      if (returnedOrder) {
        finalSyncedOrder = returnedOrder;
        await restoreOrderInventoryStock(returnedOrder.items);
      }
    }

    const isNewlySettledOrPending =
      (state.refundStatus === "succeeded" &&
        (previousRefundStatus !== "succeeded" ||
          state.refundedAmount > previousRefundedAmount)) ||
      (state.refundStatus === "pending" && previousRefundStatus !== "succeeded");

    if (sendNotification && isNewlySettledOrPending) {
      const isPending = state.refundStatus === "pending";
      await createNotificationService({
        recipient_id: finalSyncedOrder.user_id,
        recipient_role: "customer",
        type: "order_refunded",
        title: isPending ? "Refund Initiated" : "Refund Processed",
        message: isPending
          ? `A refund of ${formatInrAmount(toInr(stripeRefund.amount))} for Order #${finalSyncedOrder.order_number} has been initiated and is awaiting bank settlement.`
          : `A refund of ${formatInrAmount(toInr(stripeRefund.amount))} for Order #${finalSyncedOrder.order_number} has been issued to your original payment method.`,
        action_url: "/customer/orders",
        entity_type: "order",
        entity_id: finalSyncedOrder._id,
        metadata: {
          order_number: finalSyncedOrder.order_number,
          order_status: finalSyncedOrder.order_status,
        },
      });
    }

    return {
      order: finalSyncedOrder,
      refundStatus: state.refundStatus,
      refundedAmount: state.refundedAmount,
    };
  } catch (error: unknown) {
    if (
      stripeCode(error) === "charge_already_refunded" &&
      lockedOrder.stripe_payment_intent_id
    ) {
      const existing = await stripe.refunds.list({
        payment_intent: lockedOrder.stripe_payment_intent_id,
        limit: 20,
      });
      const { order: syncedOrder, state } = await syncStripeRefundsIntoDb({
        orderId: String(lockedOrder._id),
        stripeRefunds: existing.data,
        initiatedBy,
        note: reason,
      });
      return {
        order: syncedOrder,
        refundStatus: state.refundStatus,
        refundedAmount: state.refundedAmount,
      };
    }

    const errorMessage =
      error instanceof Error && error.message
        ? error.message
        : "Unexpected Stripe refund error";

    const revertedOrder = await Order.findByIdAndUpdate(
      lockedOrder._id,
      {
        $set: {
          ...(prevRefundStatus === "none" || prevRefundStatus === "failed"
            ? {
                payment_status:
                  currentState.refundedAmount > 0 ? "partially_refunded" : "paid",
              }
            : {}),
          refund_status: "failed",
          refund_failure_reason: errorMessage,
        },
        $inc: { __v: 1 },
      },
      { new: true }
    );

    const effectiveOrder = revertedOrder || lockedOrder;

    await notifyAdminsService({
      type: "refund_failed",
      title: "Stripe Refund Failed",
      message: `Refund of ${formatInrAmount(toInr(targetPaise))} failed for Order #${effectiveOrder.order_number}: ${errorMessage}`,
      action_url: `/admin/orders?search=${encodeURIComponent(effectiveOrder.order_number)}`,
      entity_type: "order",
      entity_id: effectiveOrder._id,
      metadata: {
        order_number: effectiveOrder.order_number,
        order_status: effectiveOrder.order_status,
      },
    });

    if (throwOnStripeError) {
      throw new ApiError(502, `Stripe refund failed: ${errorMessage}`);
    }

    return {
      order: effectiveOrder,
      refundStatus: "failed",
      refundedAmount: currentState.refundedAmount,
      errorMessage,
    };
  }
}

async function cancelUnpaidPaymentIntent(
  order: IOrder,
  actor: CancelledBy,
  cancelReason?: string
): Promise<CancelOrderResult> {
  const piId = order.stripe_payment_intent_id;
  let capturedConcurrently = false;

  if (piId) {
    try {
      await stripe.paymentIntents.cancel(piId, {
        cancellation_reason:
          actor === "customer" ? "requested_by_customer" : "abandoned",
      });
      await PaymentTransaction.findOneAndUpdate(
        { stripe_payment_intent_id: piId },
        { status: "canceled" }
      );
    } catch (error: unknown) {
      const code = stripeCode(error);
      if (code === "payment_intent_unexpected_state" || code === "resource_missing") {
        try {
          const pi = await stripe.paymentIntents.retrieve(piId, {
            expand: ["latest_charge"],
          });
          if (pi.status === "succeeded") {
            capturedConcurrently = true;
          } else if (pi.status === "canceled") {
            await PaymentTransaction.findOneAndUpdate(
              { stripe_payment_intent_id: piId },
              { status: "canceled" }
            );
          }
        } catch {
          // Keep local cancellation if Stripe retrieve fails transiently
        }
      }
    }
  }

  if (capturedConcurrently) {
    try {
      const res = await issueStripeRefundForOrderService({
        orderId: String(order._id),
        initiatedBy: actor,
        reason:
          cancelReason ||
          "Auto-refund: payment captured concurrently with order cancellation",
        throwOnStripeError: false,
        sendNotification: false,
      });
      return {
        order: res.order,
        refundStatus: res.refundStatus,
        refundErrorMessage: res.errorMessage,
      };
    } catch {
      // If webhook already acquired the refund lock (409), return the live DB state
      const liveOrder = await Order.findById(order._id);
      if (liveOrder) {
        return {
          order: liveOrder,
          refundStatus: liveOrder.refund_status,
          refundErrorMessage: liveOrder.refund_failure_reason,
        };
      }
    }
  }

  const nextPaymentStatus: PaymentStatus =
    order.payment_status === "failed" ? "failed" : "cancelled";
  const updatedOrder = await Order.findByIdAndUpdate(
    order._id,
    {
      $set: { payment_status: nextPaymentStatus, refund_status: "none" },
      $inc: { __v: 1 },
    },
    { new: true }
  );

  return { order: updatedOrder || order, refundStatus: "none" };
}

async function throwCancellationError(
  orderId: string,
  actor: "customer" | "admin",
  actorUserId?: string
): Promise<never> {
  const current = await Order.findById(orderId).lean();
  if (!current) throw new ApiError(404, "Order not found");
  if (actor === "customer" && current.user_id.toString() !== actorUserId) {
    throw new ApiError(403, "Unauthorized: You can only cancel your own orders");
  }

  const statusMessages: Partial<Record<OrderStatus, string>> = {
    cancelled: "This order has already been cancelled.",
    returned: "This order has already been returned.",
    delivered: "Delivered orders cannot be cancelled. Please request a return/refund instead.",
  };

  if (statusMessages[current.order_status]) {
    throw new ApiError(400, statusMessages[current.order_status]!);
  }

  if (
    actor === "customer" &&
    (current.order_status === "shipped" || current.order_status === "out_for_delivery")
  ) {
    throw new ApiError(
      400,
      "This order has already been dispatched and can no longer be cancelled online. You may refuse delivery or contact support."
    );
  }

  throw new ApiError(
    400,
    `Order cannot be cancelled in its current "${current.order_status}" state.`
  );
}

export async function cancelOrderWithRefundService(
  options: CancelOrderOptions
): Promise<CancelOrderResult> {
  await connectDb();
  const { orderId, actor, actorUserId, cancelReason } = options;

  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw new ApiError(400, "Invalid Order ID format");
  }
  if (actor === "customer" && (!actorUserId || !mongoose.Types.ObjectId.isValid(actorUserId))) {
    throw new ApiError(400, "Invalid user ID format");
  }

  const trimmedReason = cancelReason?.trim() || undefined;
  const filter: Record<string, unknown> = {
    _id: new mongoose.Types.ObjectId(orderId),
    order_status: { $in: CANCELLABLE_STATUSES[actor] },
    ...(actor === "customer" && actorUserId
      ? { user_id: new mongoose.Types.ObjectId(actorUserId) }
      : {}),
  };

  // Atomic lock prevents concurrent double-cancellations, double stock restoration, and ship-vs-cancel races.
  const preCancel = await Order.findOneAndUpdate(
    filter,
    {
      $set: {
        order_status: "cancelled",
        cancelled_at: new Date(),
        cancelled_by: actor,
        ...(trimmedReason ? { cancel_reason: trimmedReason } : {}),
      },
    },
    { new: false }
  );

  if (!preCancel) {
    await throwCancellationError(orderId, actor, actorUserId);
  }

  const wasPaid = Boolean(preCancel!.paid_at) || preCancel!.payment_status === "paid";
  if (wasPaid) await restoreOrderInventoryStock(preCancel!.items);
  if (preCancel!.delivery_partner_id) {
    await syncDeliveryPartnerDutyStatus(preCancel!.delivery_partner_id);
  }

  const updatedOrder = await Order.findById(preCancel!._id);
  if (!updatedOrder) throw new ApiError(404, "Order not found after cancellation");

  const outcome: CancelOrderResult = wasPaid
    ? await (async () => {
        const res = await issueStripeRefundForOrderService({
          orderId: String(updatedOrder._id),
          initiatedBy: actor,
          reason: trimmedReason || `Order cancelled by ${actor}`,
          throwOnStripeError: false,
          sendNotification: false,
        });
        return {
          order: res.order,
          refundStatus: res.refundStatus,
          refundErrorMessage: res.errorMessage,
        };
      })()
    : await cancelUnpaidPaymentIntent(updatedOrder, actor, trimmedReason);

  await dispatchCancellationNotifications(outcome.order, actor, outcome.refundStatus, trimmedReason);
  return outcome;
}

async function dispatchCancellationNotifications(
  order: IOrder,
  actor: CancelledBy,
  refundStatus: RefundStatus,
  cancelReason?: string
): Promise<void> {
  const metadata = { order_number: order.order_number, order_status: order.order_status };
  const reasonSuffix = cancelReason ? ` Reason: ${cancelReason}.` : "";
  const refundSuffix =
    refundStatus === "succeeded"
      ? ` A full refund of ${formatInrAmount(order.refunded_amount || order.pricing.total_amount)} has been issued to your original payment method.`
      : refundStatus === "pending"
        ? ` A refund of ${formatInrAmount(order.pricing.total_amount)} has been initiated and typically reflects within 5–7 business days.`
        : refundStatus === "failed"
          ? " Our team has been alerted to complete your refund shortly."
          : "";

  const tasks: Promise<unknown>[] = [
    createNotificationService({
      recipient_id: order.user_id,
      recipient_role: "customer",
      type: "order_cancelled",
      title: "Order Cancelled",
      message:
        actor === "customer"
          ? `You cancelled Order #${order.order_number}.${refundSuffix}`
          : `Order #${order.order_number} has been cancelled.${reasonSuffix}${refundSuffix}`,
      action_url: "/customer/orders",
      entity_type: "order",
      entity_id: order._id,
      metadata,
    }),
  ];

  if (actor === "customer") {
    const adminSuffix =
      refundStatus === "succeeded" || refundStatus === "pending"
        ? " Refund initiated automatically."
        : refundStatus === "failed"
          ? " Action required: automatic refund failed."
          : "";

    tasks.push(
      notifyAdminsService({
        type: "order_cancelled",
        title: "Order Cancelled by Customer",
        message: `Customer cancelled Order #${order.order_number}.${reasonSuffix}${adminSuffix}`,
        action_url: `/admin/orders?search=${encodeURIComponent(order.order_number)}`,
        entity_type: "order",
        entity_id: order._id,
        metadata,
      })
    );
  }

  if (order.delivery_partner_id) {
    tasks.push(
      dismissEntityNotificationsForRecipientService(
        order.delivery_partner_id,
        order._id,
        ["order_assigned", "order_ready_for_pickup"]
      ),
      createNotificationService({
        recipient_id: order.delivery_partner_id,
        recipient_role: "delivery-partner",
        type: "order_cancelled",
        title: "Assigned Order Cancelled",
        message: `Order #${order.order_number} was cancelled and removed from active deliveries.`,
        action_url: "/delivery/history",
        entity_type: "order",
        entity_id: order._id,
        metadata,
      })
    );
  }

  await Promise.all(tasks);
}
