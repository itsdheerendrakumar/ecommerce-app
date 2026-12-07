import "server-only";
import Stripe from "stripe";
import { connectDb } from "@/lib/db";
import stripe from "@/lib/stripe";
import Order from "@/models/order.model";
import PaymentTransaction from "@/models/payment.model";
import Product from "@/models/product.model";
import StripeWebhookEvent from "@/models/stripe-event.model";
import {
  extractChargeDetails,
  issueStripeRefundForOrderService,
  syncStripeRefundsIntoDb,
} from "@/services/order-refund.service";
import {
  createNotificationService,
  notifyAdminsService,
} from "@/services/notification.service";
import { revalidatePublicCatalog } from "@/services/public-product.service";

/**
 * Service to process verified Stripe webhook events.
 * Implements strict database-level idempotency, atomic order fulfillment,
 * stock decrement, late-payment auto-refunds, and refund synchronization.
 */
export async function handleStripeWebhookService(
  event: Stripe.Event
): Promise<{ handled: boolean; reason?: string }> {
  await connectDb();

  const stripeEventId = event.id;
  const eventType = event.type;

  // 1. Idempotency Check: Prevent duplicate processing if Stripe retries this event
  const existingEvent = await StripeWebhookEvent.findOne({
    stripe_event_id: stripeEventId,
  });
  if (existingEvent && existingEvent.status === "processed") {
    console.log(
      `[Stripe Webhook] Event ${stripeEventId} (${eventType}) was already processed. Skipping.`
    );
    return { handled: true, reason: "already_processed" };
  }

  // 2. Register/Update event record as 'processing'
  let eventRecord = existingEvent;
  if (!eventRecord) {
    eventRecord = await StripeWebhookEvent.create({
      stripe_event_id: stripeEventId,
      event_type: eventType,
      status: "processing",
      processing_attempts: 1,
      payload: event.data.object as unknown as Record<string, unknown>,
    });
  } else {
    eventRecord.processing_attempts += 1;
    eventRecord.status = "processing";
    await eventRecord.save();
  }

  try {
    switch (eventType) {
      case "payment_intent.succeeded": {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        await handlePaymentIntentSucceeded(paymentIntent);
        break;
      }

      case "payment_intent.payment_failed": {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        await handlePaymentIntentFailed(paymentIntent);
        break;
      }

      case "payment_intent.canceled": {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        await handlePaymentIntentCanceled(paymentIntent);
        break;
      }

      case "charge.refunded": {
        const charge = event.data.object as Stripe.Charge;
        await handleChargeRefunded(charge);
        break;
      }

      case "refund.created":
      case "refund.updated":
      case "refund.failed":
      case "charge.refund.updated": {
        const refund = event.data.object as Stripe.Refund;
        await handleRefundObjectEvent(refund);
        break;
      }

      default:
        console.log(`[Stripe Webhook] Unhandled event type: ${eventType}`);
        break;
    }

    eventRecord.status = "processed";
    eventRecord.processed_at = new Date();
    await eventRecord.save();

    return { handled: true };
  } catch (error: unknown) {
    console.error(`[Stripe Webhook] Error processing event ${stripeEventId}:`, error);

    const errorMessage = error instanceof Error ? error.message : String(error);
    eventRecord.status = "failed";
    eventRecord.last_error = errorMessage;
    await eventRecord.save();

    throw error;
  }
}

async function resolveOrderForPaymentIntent(paymentIntent: Stripe.PaymentIntent) {
  const orderId = paymentIntent.metadata?.order_id;
  return orderId
    ? Order.findById(orderId)
    : Order.findOne({ stripe_payment_intent_id: paymentIntent.id });
}

async function updatePaymentTransactionOnSuccess(paymentIntent: Stripe.PaymentIntent) {
  const { chargeId, receiptUrl, cardDetails } = extractChargeDetails(
    paymentIntent.latest_charge
  );

  await PaymentTransaction.findOneAndUpdate(
    { stripe_payment_intent_id: paymentIntent.id },
    {
      status: "succeeded",
      amount_received: paymentIntent.amount_received / 100,
      ...(chargeId ? { stripe_charge_id: chargeId } : {}),
      ...(receiptUrl ? { receipt_url: receiptUrl } : {}),
      ...(cardDetails ? { card_details: cardDetails } : {}),
    },
    { new: true }
  );
}

/**
 * Handles successful payment:
 * 1. Atomically claims pending Order -> 'confirmed' and 'paid'
 * 2. Safely decrements product stock
 * 3. Updates PaymentTransaction with receipt & card metadata
 * 4. If the order was cancelled while payment was in-flight, auto-refunds without decrementing stock
 */
async function handlePaymentIntentSucceeded(paymentIntent: Stripe.PaymentIntent) {
  const paymentIntentId = paymentIntent.id;
  const order = await resolveOrderForPaymentIntent(paymentIntent);

  if (!order) {
    console.warn(
      `[Stripe Webhook] Order not found for PaymentIntent: ${paymentIntentId}`
    );
    return;
  }

  // Always record latest Stripe charge/card metadata in PaymentTransaction
  await updatePaymentTransactionOnSuccess(paymentIntent);

  // Atomically claim fulfillment ONLY if order is still pending & unpaid
  const fulfilledOrder = await Order.findOneAndUpdate(
    {
      _id: order._id,
      order_status: "pending",
      payment_status: { $ne: "paid" },
    },
    {
      $set: {
        order_status: "confirmed",
        payment_status: "paid",
        paid_at: new Date(),
      },
    },
    { new: true }
  );

  if (!fulfilledOrder) {
    const latestOrder = await Order.findById(order._id);
    if (!latestOrder) return;

    if (latestOrder.order_status === "cancelled") {
      if (!latestOrder.paid_at) {
        await Order.updateOne(
          { _id: latestOrder._id, paid_at: null },
          {
            $set: {
              paid_at: new Date(),
              ...(latestOrder.payment_status === "pending" ||
              latestOrder.payment_status === "cancelled"
                ? { payment_status: "paid" }
                : {}),
            },
          }
        );
      }

      const refundAlreadyStarted =
        latestOrder.refund_status === "pending" ||
        latestOrder.refund_status === "succeeded" ||
        latestOrder.payment_status === "refunded" ||
        latestOrder.payment_status === "refund_pending";

      if (!refundAlreadyStarted) {
        await issueStripeRefundForOrderService({
          orderId: String(latestOrder._id),
          initiatedBy: "system",
          reason: "Auto-refund: payment succeeded after order cancellation",
          throwOnStripeError: false,
          sendNotification: true,
        });
      }
      return;
    }

    console.log(
      `[Stripe Webhook] Order ${latestOrder.order_number} already processed (${latestOrder.order_status}/${latestOrder.payment_status}).`
    );
    return;
  }

  for (const item of fulfilledOrder.items) {
    await Product.updateOne(
      { _id: item.product_id, stock: { $gte: item.quantity } },
      { $inc: { stock: -item.quantity } }
    );
  }
  revalidatePublicCatalog(
    fulfilledOrder.items.map((item) => item.product_id.toString())
  );

  const metadata = {
    order_number: fulfilledOrder.order_number,
    order_status: fulfilledOrder.order_status,
  };
  const adminOrderSearchUrl = `/admin/orders?search=${encodeURIComponent(fulfilledOrder.order_number)}`;

  await Promise.all([
    createNotificationService({
      recipient_id: fulfilledOrder.user_id,
      recipient_role: "customer",
      type: "order_confirmed",
      title: "Order Confirmed",
      message: `Payment received! Order #${fulfilledOrder.order_number} is confirmed.`,
      action_url: "/customer/orders",
      entity_type: "order",
      entity_id: fulfilledOrder._id,
      metadata,
    }),
    notifyAdminsService({
      type: "new_order_placed",
      title: "New Paid Order",
      message: `Order #${fulfilledOrder.order_number} (${fulfilledOrder.shipping_address?.recipient_name || fulfilledOrder.customer_email}) is ready for fulfillment.`,
      action_url: adminOrderSearchUrl,
      entity_type: "order",
      entity_id: fulfilledOrder._id,
      metadata,
    }),
  ]);

  console.log(
    `[Stripe Webhook] Successfully fulfilled Order: ${fulfilledOrder.order_number}`
  );
}

/**
 * Handles failed payment:
 * 1. Updates Order payment_status to 'failed' (without reverting paid/cancelled orders)
 * 2. Records failure reason on PaymentTransaction
 */
async function handlePaymentIntentFailed(paymentIntent: Stripe.PaymentIntent) {
  const paymentIntentId = paymentIntent.id;
  const order = await resolveOrderForPaymentIntent(paymentIntent);

  const wasAlreadyFailed = order?.payment_status === "failed";

  if (order) {
    await Order.updateOne(
      { _id: order._id, payment_status: "pending" },
      { $set: { payment_status: "failed" } }
    );
  }

  const lastPaymentError = paymentIntent.last_payment_error;

  await PaymentTransaction.findOneAndUpdate(
    { stripe_payment_intent_id: paymentIntentId },
    {
      status: "failed",
      failure_code: lastPaymentError?.code || "payment_failed",
      failure_message: lastPaymentError?.message || "Payment attempt failed",
    }
  );

  if (order && order.order_status !== "cancelled" && !wasAlreadyFailed) {
    const metadata = {
      order_number: order.order_number,
      order_status: order.order_status,
    };
    const adminOrderSearchUrl = `/admin/orders?search=${encodeURIComponent(order.order_number)}`;

    await Promise.all([
      createNotificationService({
        recipient_id: order.user_id,
        recipient_role: "customer",
        type: "payment_failed",
        title: "Payment Failed",
        message: `Payment failed for Order #${order.order_number}. Please retry checkout.`,
        action_url: "/customer/orders",
        entity_type: "order",
        entity_id: order._id,
        metadata,
      }),
      notifyAdminsService({
        type: "payment_failed",
        title: "Payment Failed",
        message: `Payment failed for Order #${order.order_number}.`,
        action_url: adminOrderSearchUrl,
        entity_type: "order",
        entity_id: order._id,
        metadata,
      }),
    ]);
  }

  console.warn(
    `[Stripe Webhook] Payment failed for PaymentIntent: ${paymentIntentId}`
  );
}

async function handlePaymentIntentCanceled(paymentIntent: Stripe.PaymentIntent) {
  const paymentIntentId = paymentIntent.id;
  const order = await resolveOrderForPaymentIntent(paymentIntent);

  await PaymentTransaction.findOneAndUpdate(
    { stripe_payment_intent_id: paymentIntentId },
    { status: "canceled" }
  );

  if (!order) return;

  await Promise.all([
    Order.updateOne(
      { _id: order._id, payment_status: "pending" },
      { $set: { payment_status: "cancelled" } }
    ),
    Order.updateOne(
      { _id: order._id, order_status: "pending" },
      {
        $set: {
          order_status: "cancelled",
          cancelled_at: order.cancelled_at || new Date(),
          cancelled_by: order.cancelled_by || "system",
          cancel_reason:
            order.cancel_reason || "Payment session expired or was canceled on Stripe",
        },
      }
    ),
  ]);
}

/**
 * Handles `charge.refunded` webhook:
 * Synchronizes all Stripe refunds into PaymentTransaction & Order without overwriting
 * cancelled order_status to returned.
 */
async function handleChargeRefunded(charge: Stripe.Charge) {
  const paymentIntentId =
    typeof charge.payment_intent === "string"
      ? charge.payment_intent
      : charge.payment_intent?.id ?? null;

  if (!paymentIntentId) return;

  const order = await Order.findOne({
    stripe_payment_intent_id: paymentIntentId,
  })
    .select("_id")
    .lean();
  if (!order) return;

  let stripeRefunds = charge.refunds?.data || [];
  if (stripeRefunds.length === 0) {
    const listed = await stripe.refunds.list({
      payment_intent: paymentIntentId,
      limit: 20,
    });
    stripeRefunds = listed.data;
  }

  const {
    order: updatedOrder,
    state,
    previousRefundStatus,
    previousRefundedAmount,
  } = await syncStripeRefundsIntoDb({
    orderId: String(order._id),
    stripeRefunds,
  });

  await notifyOnWebhookRefundTransition({
    order: updatedOrder,
    previousRefundStatus,
    previousRefundedAmount,
    nextRefundStatus: state.refundStatus,
    nextRefundedAmount: state.refundedAmount,
    failureReason: state.refundFailureReason,
  });

  console.log(
    `[Stripe Webhook] Synced charge.refunded for Order: ${updatedOrder.order_number} (${state.paymentStatus})`
  );
}

/**
 * Handles `refund.created`, `refund.updated`, `refund.failed`, and `charge.refund.updated`
 * for asynchronous settlement updates (e.g., pending -> succeeded or failed).
 */
async function handleRefundObjectEvent(refund: Stripe.Refund) {
  const paymentIntentId =
    typeof refund.payment_intent === "string"
      ? refund.payment_intent
      : refund.payment_intent?.id ?? null;

  if (!paymentIntentId) return;

  const order = await Order.findOne({
    stripe_payment_intent_id: paymentIntentId,
  })
    .select("_id")
    .lean();
  if (!order) return;

  const {
    order: updatedOrder,
    state,
    previousRefundStatus,
    previousRefundedAmount,
  } = await syncStripeRefundsIntoDb({
    orderId: String(order._id),
    stripeRefunds: [refund],
  });

  await notifyOnWebhookRefundTransition({
    order: updatedOrder,
    previousRefundStatus,
    previousRefundedAmount,
    nextRefundStatus: state.refundStatus,
    nextRefundedAmount: state.refundedAmount,
    failureReason: state.refundFailureReason,
  });

  console.log(
    `[Stripe Webhook] Synced ${refund.id} (${refund.status}) for Order: ${updatedOrder.order_number}`
  );
}

async function notifyOnWebhookRefundTransition(params: {
  order: {
    _id: unknown;
    user_id: unknown;
    order_number: string;
    order_status: string;
    refunded_amount: number;
  };
  previousRefundStatus?: string;
  previousRefundedAmount: number;
  nextRefundStatus: string;
  nextRefundedAmount: number;
  failureReason?: string;
}) {
  const {
    order,
    previousRefundStatus,
    previousRefundedAmount,
    nextRefundStatus,
    nextRefundedAmount,
    failureReason,
  } = params;

  const metadata = {
    order_number: order.order_number,
    order_status: order.order_status,
  };

  if (
    nextRefundStatus === "succeeded" &&
    (previousRefundStatus !== "succeeded" ||
      nextRefundedAmount > previousRefundedAmount)
  ) {
    await createNotificationService({
      recipient_id: order.user_id as string,
      recipient_role: "customer",
      type: "order_refunded",
      title: "Refund Completed",
      message: `₹${nextRefundedAmount.toLocaleString("en-IN")} for Order #${order.order_number} has been settled to your original payment method.`,
      action_url: "/customer/orders",
      entity_type: "order",
      entity_id: order._id as string,
      metadata,
    });
  } else if (
    nextRefundStatus === "failed" &&
    previousRefundStatus !== "failed"
  ) {
    await notifyAdminsService({
      type: "refund_failed",
      title: "Stripe Refund Failed",
      message: `Async refund failed for Order #${order.order_number}${failureReason ? `: ${failureReason}` : "."}`,
      action_url: `/admin/orders?search=${encodeURIComponent(order.order_number)}`,
      entity_type: "order",
      entity_id: order._id as string,
      metadata,
    });
  }
}
