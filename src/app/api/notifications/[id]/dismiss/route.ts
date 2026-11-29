import "server-only";
import type { NextRequest } from "next/server";
import { asyncHandler } from "@/lib/api-async-handler";
import ApiError from "@/lib/api-error";
import { apiResponse } from "@/lib/api-response";
import { validateToken } from "@/lib/validateToken";
import { notificationIdSchema } from "@/lib/validations/notification";
import { dismissNotificationService } from "@/services/notification.service";

/**
 * Controller: Dismisses a single notification so it is removed from the user's listing.
 */
export const PATCH = asyncHandler(
  async (_request: NextRequest, context: { params: Promise<Record<string, string>> }) => {
    const user = await validateToken();
    const { id } = await context.params;

    const parsed = notificationIdSchema.safeParse(id);
    if (!parsed.success) {
      throw new ApiError(400, "Invalid notification ID format");
    }

    const result = await dismissNotificationService(user._id, parsed.data);

    return Response.json(
      apiResponse("Notification dismissed successfully", result),
      { status: 200 }
    );
  }
);
