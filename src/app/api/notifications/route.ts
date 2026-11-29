import "server-only";
import type { NextRequest } from "next/server";
import { asyncHandler } from "@/lib/api-async-handler";
import ApiError from "@/lib/api-error";
import { apiResponse } from "@/lib/api-response";
import { validateToken } from "@/lib/validateToken";
import { getNotificationsQuerySchema } from "@/lib/validations/notification";
import { getUserNotificationsService } from "@/services/notification.service";

/**
 * Controller: Returns active (non-dismissed) notifications for the authenticated user.
 */
export const GET = asyncHandler(async (request: NextRequest) => {
  const user = await validateToken();

  const { searchParams } = new URL(request.url);
  const parsed = getNotificationsQuerySchema.safeParse({
    limit: searchParams.get("limit") ?? undefined,
  });

  if (!parsed.success) {
    throw new ApiError(400, "Invalid notifications query parameters", [
      parsed.error.flatten().fieldErrors,
    ]);
  }

  const result = await getUserNotificationsService(user._id, parsed.data.limit);

  return Response.json(
    apiResponse("Notifications retrieved successfully", result.notifications, {
      unreadCount: result.unreadCount,
    }),
    { status: 200 }
  );
});
