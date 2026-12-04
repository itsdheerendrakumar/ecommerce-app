import "server-only";
import mongoose from "mongoose";
import { connectDb } from "@/lib/db";
import ApiError from "@/lib/api-error";
import Order, { IOrder, OrderStatus } from "@/models/order.model";
import PaymentTransaction from "@/models/payment.model";
import User from "@/models/user.model";
import { syncDeliveryPartnerDutyStatus } from "@/services/delivery/rider-state.service";
import {
  cancelOrderWithRefundService,
  issueStripeRefundForOrderService,
  restoreOrderInventoryStock,
  type IssueStripeRefundResult,
} from "@/services/order-refund.service";
import {
  createNotificationService,
  dismissEntityNotificationsForRecipientService,
} from "@/services/notification.service";
import type { RefundOrderInput } from "@/lib/validations/admin-order";

export interface GetAdminOrdersParams {
  search?: string;
  order_status?: string;
  payment_status?: string;
  sortBy?: string;
  page?: number;
  limit?: number;
}

export interface AdminOrderStats {
  totalOrders: number;
  totalRevenue: number;
  pendingFulfillment: number;
  inTransit: number;
  delivered: number;
  cancelled: number;
}

export interface GetAdminOrdersResult {
  orders: any[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  stats: AdminOrderStats;
}

const VALID_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["cancelled", "returned"],
  out_for_delivery: ["cancelled", "returned"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};

export async function getAdminOrdersService(
  params: GetAdminOrdersParams = {}
): Promise<GetAdminOrdersResult> {
  await connectDb();

  const {
    search,
    order_status,
    payment_status,
    sortBy = "newest",
    page = 1,
    limit = 10,
  } = params;

  const query: Record<string, any> = {};

  if (order_status && order_status !== "all") {
    query.order_status = order_status;
  }

  if (payment_status && payment_status !== "all") {
    query.payment_status = payment_status;
  }

  if (search && search.trim()) {
    const q = search.trim();
    query.$or = [
      { order_number: { $regex: q, $options: "i" } },
      { customer_email: { $regex: q, $options: "i" } },
      { customer_phone: { $regex: q, $options: "i" } },
      { "shipping_address.recipient_name": { $regex: q, $options: "i" } },
      { "shipping_address.city": { $regex: q, $options: "i" } },
    ];
  }

  let sortOption: Record<string, 1 | -1> = { createdAt: -1 };
  if (sortBy === "oldest") {
    sortOption = { createdAt: 1 };
  } else if (sortBy === "amount-high") {
    sortOption = { "pricing.total_amount": -1 };
  } else if (sortBy === "amount-low") {
    sortOption = { "pricing.total_amount": 1 };
  }

  const skip = (page - 1) * limit;

  const [orders, total, stats] = await Promise.all([
    Order.find(query)
      .populate("delivery_partner_id", "name email phone profile_picture")
      .populate("user_id", "name email phone")
      .populate("items.product_id", "images name category")
      .sort(sortOption)
      .skip(skip)
      .limit(limit)
      .lean(),
    Order.countDocuments(query),
    getAdminOrderStatsInternal(),
  ]);

  const totalPages = Math.ceil(total / limit) || 1;

  return {
    orders,
    meta: {
      page,
      limit,
      total,
      totalPages,
    },
    stats,
  };
}

async function getAdminOrderStatsInternal(): Promise<AdminOrderStats> {
  const [counts, revenueResult] = await Promise.all([
    Order.aggregate([
      {
        $group: {
          _id: "$order_status",
          count: { $sum: 1 },
        },
      },
    ]),
    Order.aggregate([
      {
        $match: {
          payment_status: {
            $in: ["paid", "refund_pending", "refunded", "partially_refunded"],
          },
        },
      },
      {
        $group: {
          _id: null,
          grossRevenue: { $sum: "$pricing.total_amount" },
          refundedAmount: { $sum: { $ifNull: ["$refunded_amount", 0] } },
        },
      },
    ]),
  ]);

  const statusMap: Record<string, number> = {};
  let totalOrders = 0;

  for (const item of counts) {
    statusMap[item._id] = item.count;
    totalOrders += item.count;
  }

  const grossRevenue = revenueResult[0]?.grossRevenue || 0;
  const refundedTotal = revenueResult[0]?.refundedAmount || 0;
  const totalRevenue = Math.max(0, Number((grossRevenue - refundedTotal).toFixed(2)));
  const pendingFulfillment =
    (statusMap["confirmed"] || 0) + (statusMap["processing"] || 0) + (statusMap["pending"] || 0);
  const inTransit =
    (statusMap["shipped"] || 0) + (statusMap["out_for_delivery"] || 0);
  const delivered = statusMap["delivered"] || 0;
  const cancelled = (statusMap["cancelled"] || 0) + (statusMap["returned"] || 0);

  return {
    totalOrders,
    totalRevenue,
    pendingFulfillment,
    inTransit,
    delivered,
    cancelled,
  };
}

export async function getAdminOrderDetailService(orderId: string): Promise<any> {
  await connectDb();

  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw new ApiError(400, "Invalid Order ID format");
  }

  const order = await Order.findById(orderId)
    .populate("delivery_partner_id", "name email phone profile_picture")
    .populate("user_id", "name email phone")
    .populate("items.product_id", "images name category")
    .lean();

  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  const payment = await PaymentTransaction.findOne({ order_id: order._id }).lean();

  return {
    ...order,
    payment,
  };
}

export async function updateAdminOrderStatusService(
  orderId: string,
  newStatus: OrderStatus,
  cancelReason?: string
): Promise<IOrder> {
  await connectDb();

  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw new ApiError(400, "Invalid Order ID format");
  }

  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  const currentStatus = order.order_status;

  if (currentStatus === newStatus) {
    return order;
  }

  if (currentStatus === "delivered" && newStatus !== "returned") {
    throw new ApiError(400, "Order is already marked as Delivered. Delivered orders cannot be modified.");
  }
  if (currentStatus === "cancelled") {
    throw new ApiError(400, "Order is already Cancelled. Cancelled orders cannot be resumed.");
  }
  if (currentStatus === "returned") {
    throw new ApiError(400, "Order is already Returned. Returned orders cannot be modified.");
  }

  const allowedNextStatuses = VALID_STATUS_TRANSITIONS[currentStatus] || [];
  if (!allowedNextStatuses.includes(newStatus)) {
    if (newStatus === "out_for_delivery" || newStatus === "delivered") {
      throw new ApiError(
        400,
        `Status "${newStatus.replace(/_/g, " ")}" can only be updated by the assigned delivery partner.`
      );
    }
    throw new ApiError(
      400,
      `Invalid order status progression. Cannot transition from "${currentStatus}" to "${newStatus}".`
    );
  }

  if (newStatus === "shipped" && !order.delivery_partner_id) {
    throw new ApiError(
      400,
      'Cannot change status to "shipped". A delivery partner must be assigned before dispatching.'
    );
  }

  if (newStatus === "processing" || newStatus === "shipped") {
    if (order.payment_status !== "paid") {
      throw new ApiError(
        400,
        `Cannot fulfill unpaid order. Payment status is currently "${order.payment_status}".`
      );
    }
  }

  if (newStatus === "cancelled") {
    const result = await cancelOrderWithRefundService({
      orderId,
      actor: "admin",
      cancelReason,
    });
    return result.order;
  }

  if (newStatus === "returned") {
    const preReturnOrder = await Order.findOneAndUpdate(
      {
        _id: order._id,
        order_status: { $in: ["shipped", "out_for_delivery", "delivered"] },
      },
      { $set: { order_status: "returned" } },
      { new: false }
    );

    if (!preReturnOrder) {
      throw new ApiError(
        400,
        `Invalid order status progression. Cannot transition from "${currentStatus}" to "returned".`
      );
    }

    if (
      Boolean(preReturnOrder.paid_at) ||
      ["paid", "refund_pending", "partially_refunded", "refunded"].includes(
        preReturnOrder.payment_status
      )
    ) {
      await restoreOrderInventoryStock(preReturnOrder.items);
    }

    const updatedReturnOrder = await Order.findById(preReturnOrder._id);
    if (!updatedReturnOrder) {
      throw new ApiError(404, "Order not found");
    }

    if (updatedReturnOrder.delivery_partner_id) {
      await syncDeliveryPartnerDutyStatus(updatedReturnOrder.delivery_partner_id);
    }

    await dispatchAdminOrderStatusNotifications(
      updatedReturnOrder,
      "returned",
      cancelReason
    );
    return updatedReturnOrder;
  }

  order.order_status = newStatus;

  if (newStatus === "shipped" && !order.shipped_at) {
    order.shipped_at = new Date();
  }

  await order.save();

  await dispatchAdminOrderStatusNotifications(order, newStatus, cancelReason);

  return order;
}

export async function refundAdminOrderService(
  orderId: string,
  input: RefundOrderInput
): Promise<IssueStripeRefundResult> {
  return issueStripeRefundForOrderService({
    orderId,
    amountInInr: input.amount,
    initiatedBy: "admin",
    reason: input.reason,
    markReturned: input.mark_returned,
    throwOnStripeError: true,
    sendNotification: true,
  });
}

async function dispatchAdminOrderStatusNotifications(
  order: IOrder,
  newStatus: OrderStatus,
  cancelReason?: string
): Promise<void> {
  const locationParts = [
    order.shipping_address?.city,
    order.shipping_address?.pin_code,
  ].filter(Boolean);
  const locationLabel = locationParts.length > 0 ? ` (${locationParts.join(", ")})` : "";
  const metadata = {
    order_number: order.order_number,
    order_status: newStatus,
  };

  if (newStatus === "processing") {
    await createNotificationService({
      recipient_id: order.user_id,
      recipient_role: "customer",
      type: "order_processing",
      title: "Order Being Packed",
      message: `Order #${order.order_number} is now being packed and prepared for dispatch.`,
      action_url: "/customer/orders",
      entity_type: "order",
      entity_id: order._id,
      metadata,
    });
    return;
  }

  if (newStatus === "shipped") {
    await createNotificationService({
      recipient_id: order.user_id,
      recipient_role: "customer",
      type: "order_shipped",
      title: "Order Shipped",
      message: `Order #${order.order_number} has been dispatched and handed to our delivery partner.`,
      action_url: "/customer/orders",
      entity_type: "order",
      entity_id: order._id,
      metadata,
    });

    if (order.delivery_partner_id) {
      await dismissEntityNotificationsForRecipientService(
        order.delivery_partner_id,
        order._id,
        ["order_assigned"]
      );
      await createNotificationService({
        recipient_id: order.delivery_partner_id,
        recipient_role: "delivery-partner",
        type: "order_ready_for_pickup",
        title: "Order Ready for Pickup",
        message: `Order #${order.order_number}${locationLabel} is packed and ready for pickup.`,
        action_url: "/delivery",
        entity_type: "order",
        entity_id: order._id,
        metadata,
      });
    }
    return;
  }

  if (newStatus === "cancelled" || newStatus === "returned") {
    const isCancelled = newStatus === "cancelled";
    await createNotificationService({
      recipient_id: order.user_id,
      recipient_role: "customer",
      type: isCancelled ? "order_cancelled" : "order_returned",
      title: isCancelled ? "Order Cancelled" : "Order Returned",
      message: isCancelled
        ? `Order #${order.order_number} has been cancelled.${cancelReason ? ` Reason: ${cancelReason}` : ""}`
        : `Order #${order.order_number} has been marked as returned.`,
      action_url: "/customer/orders",
      entity_type: "order",
      entity_id: order._id,
      metadata,
    });

    if (order.delivery_partner_id) {
      await dismissEntityNotificationsForRecipientService(
        order.delivery_partner_id,
        order._id,
        ["order_assigned", "order_ready_for_pickup"]
      );
      await createNotificationService({
        recipient_id: order.delivery_partner_id,
        recipient_role: "delivery-partner",
        type: isCancelled ? "order_cancelled" : "order_returned",
        title: isCancelled ? "Assigned Order Cancelled" : "Assigned Order Returned",
        message: isCancelled
          ? `Order #${order.order_number} was cancelled and removed from active deliveries.`
          : `Order #${order.order_number} was marked as returned.`,
        action_url: "/delivery/history",
        entity_type: "order",
        entity_id: order._id,
        metadata,
      });
    }
  }
}

export async function assignDeliveryPartnerService(
  orderId: string,
  deliveryPartnerUserId: string
): Promise<IOrder> {
  await connectDb();

  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw new ApiError(400, "Invalid Order ID format");
  }
  if (!mongoose.Types.ObjectId.isValid(deliveryPartnerUserId)) {
    throw new ApiError(400, "Invalid Delivery Partner ID format");
  }

  const [order, deliveryPartner] = await Promise.all([
    Order.findById(orderId),
    User.findOne({ _id: deliveryPartnerUserId, role: "delivery-partner" }),
  ]);

  if (!order) {
    throw new ApiError(404, "Order not found");
  }
  if (!deliveryPartner) {
    throw new ApiError(404, "Delivery partner account not found or user is not a delivery partner");
  }
  if (deliveryPartner.is_active === false) {
    throw new ApiError(400, "Cannot assign inactive or suspended delivery partner");
  }

  if (
    ["out_for_delivery", "delivered", "cancelled", "returned"].includes(
      order.order_status
    )
  ) {
    throw new ApiError(
      400,
      `Cannot assign driver to an order that is already ${order.order_status.replace(/_/g, " ")}.`
    );
  }

  const previousPartnerId = order.delivery_partner_id
    ? order.delivery_partner_id.toString()
    : null;
  const nextPartnerId = deliveryPartner._id.toString();

  order.delivery_partner_id = deliveryPartner._id;

  if (order.order_status === "confirmed") {
    order.order_status = "processing";
  }

  await order.save();

  if (previousPartnerId !== nextPartnerId) {
    const metadata = {
      order_number: order.order_number,
      order_status: order.order_status,
    };

    if (previousPartnerId) {
      await dismissEntityNotificationsForRecipientService(
        previousPartnerId,
        order._id,
        ["order_assigned", "order_ready_for_pickup"]
      );
      await createNotificationService({
        recipient_id: previousPartnerId,
        recipient_role: "delivery-partner",
        type: "order_reassigned",
        title: "Order Reassigned",
        message: `Order #${order.order_number} was reassigned to another delivery partner.`,
        action_url: "/delivery",
        entity_type: "order",
        entity_id: order._id,
        metadata,
      });
    }

    const locationParts = [
      order.shipping_address?.city,
      order.shipping_address?.pin_code,
    ].filter(Boolean);
    const locationLabel = locationParts.length > 0 ? ` (${locationParts.join(", ")})` : "";
    const statusHint =
      order.order_status === "shipped"
        ? "Ready for pickup!"
        : "Preparing at store for dispatch.";

    await createNotificationService({
      recipient_id: deliveryPartner._id,
      recipient_role: "delivery-partner",
      type: "order_assigned",
      title: "New Order Assigned",
      message: `Order #${order.order_number}${locationLabel} assigned to you. ${statusHint}`,
      action_url: "/delivery",
      entity_type: "order",
      entity_id: order._id,
      metadata,
    });
  }

  return order;
}
