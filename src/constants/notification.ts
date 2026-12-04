export const NOTIFICATION_TYPES = [
  "order_assigned",
  "order_ready_for_pickup",
  "order_reassigned",
  "order_confirmed",
  "order_processing",
  "order_shipped",
  "order_out_for_delivery",
  "order_delivered",
  "order_cancelled",
  "order_returned",
  "order_refunded",
  "refund_failed",
  "new_order_placed",
  "payment_failed",
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export type NotificationRecipientRole = "admin" | "customer" | "delivery-partner";

export type NotificationEntityType = "order";

export interface NotificationMetadata {
  order_number?: string;
  order_status?: string;
}

export interface NotificationItem {
  _id: string;
  recipient_id: string;
  recipient_role: NotificationRecipientRole;
  type: NotificationType;
  title: string;
  message: string;
  action_url: string;
  entity_type: NotificationEntityType;
  entity_id?: string;
  metadata?: NotificationMetadata;
  is_dismissed: boolean;
  dismissed_at?: string | null;
  createdAt: string;
  updatedAt: string;
}
