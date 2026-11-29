import "server-only";
import { asyncHandler } from "@/lib/api-async-handler";
import { apiResponse } from "@/lib/api-response";
import { validateToken } from "@/lib/validateToken";
import { dismissAllNotificationsService } from "@/services/notification.service";

/**
 * Controller: Dismisses all active notifications for the authenticated user.
 */
export const PATCH = asyncHandler(async () => {
  const user = await validateToken();
  const result = await dismissAllNotificationsService(user._id);

  return Response.json(
    apiResponse("All notifications cleared successfully", result),
    { status: 200 }
  );
});
