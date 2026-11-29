import instance from "./axios";
import type { NotificationItem } from "@/constants/notification";

export interface GetNotificationsResponse {
  message: string;
  data?: {
    data: NotificationItem[];
  };
  meta?: {
    unreadCount: number;
  };
}

export interface DismissNotificationResponse {
  message: string;
  data?: {
    data: {
      _id: string;
      is_dismissed: boolean;
    };
  };
}

export interface DismissAllNotificationsResponse {
  message: string;
  data?: {
    data: {
      dismissedCount: number;
    };
  };
}

export async function getNotificationsApi(
  limit = 20
): Promise<GetNotificationsResponse> {
  const response = await instance.get<GetNotificationsResponse>(
    `/notifications?limit=${limit}`
  );
  return response.data;
}

export async function dismissNotificationApi(
  notificationId: string
): Promise<DismissNotificationResponse> {
  const response = await instance.patch<DismissNotificationResponse>(
    `/notifications/${notificationId}/dismiss`
  );
  return response.data;
}

export async function dismissAllNotificationsApi(): Promise<DismissAllNotificationsResponse> {
  const response = await instance.patch<DismissAllNotificationsResponse>(
    "/notifications/dismiss-all"
  );
  return response.data;
}
