"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys } from "@/constants/query-key";
import type { NotificationItem } from "@/constants/notification";
import {
  dismissAllNotificationsApi,
  dismissNotificationApi,
  getNotificationsApi,
  type GetNotificationsResponse,
} from "@/lib/client-api/notification";
import { useAppStore } from "@/store/useAppStore";

const NOTIFICATION_POLL_INTERVAL_MS = 15_000;

export function useNotifications(enabled = true) {
  const queryClient = useQueryClient();
  const user = useAppStore((state) => state.user);
  const userId = user?._id;
  const queryKey = [queryKeys.notifications, userId] as const;

  const notificationsQuery = useQuery({
    queryKey,
    queryFn: () => getNotificationsApi(20),
    enabled: enabled && Boolean(userId),
    refetchInterval: NOTIFICATION_POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    staleTime: 10_000,
  });

  const dismissMutation = useMutation({
    mutationKey: [queryKeys.notifications, "dismiss"],
    mutationFn: (notificationId: string) => dismissNotificationApi(notificationId),
    onMutate: async (notificationId) => {
      await queryClient.cancelQueries({ queryKey });
      const previousData = queryClient.getQueryData<GetNotificationsResponse>(queryKey);

      queryClient.setQueryData<GetNotificationsResponse>(queryKey, (current) => {
        if (!current) return current;
        const existingList = current.data?.data ?? [];
        const filtered = existingList.filter((item) => item._id !== notificationId);
        const removedCount = existingList.length - filtered.length;
        const currentCount = current.meta?.unreadCount ?? existingList.length;

        return {
          ...current,
          data: {
            data: filtered,
          },
          meta: {
            unreadCount: Math.max(0, currentCount - removedCount),
          },
        };
      });

      return { previousData };
    },
    onError: (_err, _id, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(queryKey, context.previousData);
      }
      toast.error("Failed to remove notification");
    },
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey: [queryKeys.notifications] }) <= 1) {
        queryClient.invalidateQueries({ queryKey });
      }
    },
  });

  const dismissAllMutation = useMutation({
    mutationKey: [queryKeys.notifications, "dismiss-all"],
    mutationFn: dismissAllNotificationsApi,
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey });
      const previousData = queryClient.getQueryData<GetNotificationsResponse>(queryKey);

      queryClient.setQueryData<GetNotificationsResponse>(queryKey, (current) => {
        if (!current) return current;
        return {
          ...current,
          data: { data: [] },
          meta: { unreadCount: 0 },
        };
      });

      return { previousData };
    },
    onError: (_err, _vars, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(queryKey, context.previousData);
      }
      toast.error("Failed to clear notifications");
    },
    onSuccess: () => {
      toast.success("All notifications cleared");
    },
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey: [queryKeys.notifications] }) <= 1) {
        queryClient.invalidateQueries({ queryKey });
      }
    },
  });

  const notifications: NotificationItem[] = notificationsQuery.data?.data?.data ?? [];
  const unreadCount = notificationsQuery.data?.meta?.unreadCount ?? notifications.length;

  return {
    notifications,
    unreadCount,
    isLoading: notificationsQuery.isLoading,
    isFetching: notificationsQuery.isFetching,
    isError: notificationsQuery.isError,
    refetch: notificationsQuery.refetch,
    dismissNotification: dismissMutation.mutate,
    dismissNotificationAsync: dismissMutation.mutateAsync,
    dismissAllNotifications: dismissAllMutation.mutate,
    isDismissingAll: dismissAllMutation.isPending,
  };
}
