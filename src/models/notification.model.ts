import { Schema, model, models, type Model, type Types } from "mongoose";
import {
  NOTIFICATION_TYPES,
  type NotificationEntityType,
  type NotificationMetadata,
  type NotificationRecipientRole,
  type NotificationType,
} from "@/constants/notification";

export interface INotification {
  recipient_id: Types.ObjectId;
  recipient_role: NotificationRecipientRole;
  type: NotificationType;
  title: string;
  message: string;
  action_url: string;
  entity_type: NotificationEntityType;
  entity_id?: Types.ObjectId;
  metadata?: NotificationMetadata;
  is_dismissed: boolean;
  dismissed_at?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const notificationMetadataSchema = new Schema<NotificationMetadata>(
  {
    order_number: { type: String, trim: true },
    order_status: { type: String, trim: true },
  },
  { _id: false }
);

const notificationSchema = new Schema<INotification>(
  {
    recipient_id: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    recipient_role: {
      type: String,
      enum: ["admin", "customer", "delivery-partner"],
      required: true,
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 400,
    },
    action_url: {
      type: String,
      required: true,
      trim: true,
    },
    entity_type: {
      type: String,
      enum: ["order"],
      default: "order",
    },
    entity_id: {
      type: Schema.Types.ObjectId,
      ref: "Order",
    },
    metadata: {
      type: notificationMetadataSchema,
    },
    is_dismissed: {
      type: Boolean,
      default: false,
      index: true,
    },
    dismissed_at: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Fast listing & unread count lookup for a user's active notifications
notificationSchema.index({ recipient_id: 1, is_dismissed: 1, createdAt: -1 });
// Fast cleanup when an order is reassigned or cancelled
notificationSchema.index({ recipient_id: 1, entity_id: 1, type: 1, is_dismissed: 1 });
// Auto-purge dismissed notifications 30 days after dismissal
notificationSchema.index(
  { dismissed_at: 1 },
  { expireAfterSeconds: 60 * 60 * 24 * 30 }
);

const Notification: Model<INotification> =
  (models.Notification as Model<INotification>) ||
  model<INotification>("Notification", notificationSchema);

export default Notification;
