import { z } from "zod";

export const getNotificationsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const notificationIdSchema = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid notification ID format");

export type GetNotificationsQuery = z.infer<typeof getNotificationsQuerySchema>;
