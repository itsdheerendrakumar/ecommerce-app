import "server-only";
import mongoose from "mongoose";
import { connectDb } from "@/lib/db";
import ApiError from "@/lib/api-error";
import Notification from "@/models/notification.model";
import User from "@/models/user.model";
import type {
  NotificationEntityType,
  NotificationMetadata,
  NotificationRecipientRole,
  NotificationType,
} from "@/constants/notification";

export interface CreateNotificationInput {
  recipient_id: string | mongoose.Types.ObjectId;
  recipient_role: NotificationRecipientRole;
  type: NotificationType;
  title: string;
  message: string;
  action_url: string;
  entity_type?: NotificationEntityType;
  entity_id?: string | mongoose.Types.ObjectId;
  metadata?: NotificationMetadata;
}

export interface NotifyAdminsInput {
  type: NotificationType;
  title: string;
  message: string;
  action_url: string;
  entity_type?: NotificationEntityType;
  entity_id?: string | mongoose.Types.ObjectId;
  metadata?: NotificationMetadata;
}

export interface GetUserNotificationsResult {
  notifications: unknown[];
  unreadCount: number;
}

function toObjectId(id: string | mongoose.Types.ObjectId, label: string): mongoose.Types.ObjectId {
  const idStr = String(id);
  if (!mongoose.Types.ObjectId.isValid(idStr)) {
    throw new ApiError(400, `Invalid ${label} format`);
  }
  return new mongoose.Types.ObjectId(idStr);
}

/**
 * Persists a notification without throwing on transient DB errors,
 * so core order/payment workflows never fail due to notification delivery.
 */
export async function createNotificationService(
  input: CreateNotificationInput
): Promise<void> {
  try {
    await connectDb();

    const recipientObjectId = toObjectId(input.recipient_id, "recipient ID");
    const entityObjectId = input.entity_id
      ? toObjectId(input.entity_id, "entity ID")
      : undefined;

    await Notification.create({
      recipient_id: recipientObjectId,
      recipient_role: input.recipient_role,
      type: input.type,
      title: input.title,
      message: input.message,
      action_url: input.action_url,
      entity_type: input.entity_type ?? "order",
      entity_id: entityObjectId,
      metadata: input.metadata,
      is_dismissed: false,
    });
  } catch (error) {
    console.error("[Notification] Failed to create notification:", error);
  }
}

/**
 * Broadcasts a notification to all active admin users.
 */
export async function notifyAdminsService(input: NotifyAdminsInput): Promise<void> {
  try {
    await connectDb();

    const admins = await User.find({
      role: "admin",
      is_active: { $ne: false },
    })
      .select("_id")
      .lean();

    if (admins.length === 0) {
      return;
    }

    const entityObjectId = input.entity_id
      ? toObjectId(input.entity_id, "entity ID")
      : undefined;

    const docs = admins.map((admin) => ({
      recipient_id: admin._id,
      recipient_role: "admin" as const,
      type: input.type,
      title: input.title,
      message: input.message,
      action_url: input.action_url,
      entity_type: input.entity_type ?? ("order" as const),
      entity_id: entityObjectId,
      metadata: input.metadata,
      is_dismissed: false,
    }));

    await Notification.insertMany(docs);
  } catch (error) {
    console.error("[Notification] Failed to notify admins:", error);
  }
}

/**
 * Dismisses stale active notifications for a specific recipient and entity
 * (e.g., when an order is reassigned to a different delivery partner or cancelled).
 */
export async function dismissEntityNotificationsForRecipientService(
  recipientId: string | mongoose.Types.ObjectId,
  entityId: string | mongoose.Types.ObjectId,
  types?: NotificationType[]
): Promise<void> {
  try {
    await connectDb();

    const recipientObjectId = toObjectId(recipientId, "recipient ID");
    const entityObjectId = toObjectId(entityId, "entity ID");

    const filter: Record<string, unknown> = {
      recipient_id: recipientObjectId,
      entity_id: entityObjectId,
      is_dismissed: false,
    };

    if (types && types.length > 0) {
      filter.type = { $in: types };
    }

    await Notification.updateMany(filter, {
      $set: {
        is_dismissed: true,
        dismissed_at: new Date(),
      },
    });
  } catch (error) {
    console.error("[Notification] Failed to dismiss stale notifications:", error);
  }
}

/**
 * Returns active (non-dismissed) notifications and total active count for a user.
 */
export async function getUserNotificationsService(
  userId: string,
  limit = 20
): Promise<GetUserNotificationsResult> {
  await connectDb();

  const recipientObjectId = toObjectId(userId, "user ID");
  const safeLimit = Math.max(1, Math.min(50, limit));

  const filter = {
    recipient_id: recipientObjectId,
    is_dismissed: false,
  };

  const [notifications, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .limit(safeLimit)
      .lean(),
    Notification.countDocuments(filter),
  ]);

  return {
    notifications,
    unreadCount,
  };
}

/**
 * Marks a single notification as dismissed so it is removed from the user's listing.
 * Idempotent if already dismissed by the same owner.
 */
export async function dismissNotificationService(
  userId: string,
  notificationId: string
): Promise<{ _id: string; is_dismissed: boolean }> {
  await connectDb();

  const recipientObjectId = toObjectId(userId, "user ID");
  const notifObjectId = toObjectId(notificationId, "notification ID");

  const existing = await Notification.findOne({
    _id: notifObjectId,
    recipient_id: recipientObjectId,
  });

  if (!existing) {
    throw new ApiError(404, "Notification not found");
  }

  if (!existing.is_dismissed) {
    existing.is_dismissed = true;
    existing.dismissed_at = new Date();
    await existing.save();
  }

  return {
    _id: String(existing._id),
    is_dismissed: true,
  };
}

/**
 * Marks all active notifications for a user as dismissed.
 */
export async function dismissAllNotificationsService(
  userId: string
): Promise<{ dismissedCount: number }> {
  await connectDb();

  const recipientObjectId = toObjectId(userId, "user ID");

  const result = await Notification.updateMany(
    {
      recipient_id: recipientObjectId,
      is_dismissed: false,
    },
    {
      $set: {
        is_dismissed: true,
        dismissed_at: new Date(),
      },
    }
  );

  return {
    dismissedCount: result.modifiedCount ?? 0,
  };
}
