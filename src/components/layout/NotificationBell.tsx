"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Dialog as NotificationPanelPrimitive } from "@base-ui/react/dialog";
import { formatDistanceToNow } from "date-fns";
import {
  AlertTriangle,
  Bell,
  BellOff,
  CheckCheck,
  CheckCircle2,
  ChevronRight,
  Package,
  PackageCheck,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  Truck,
  X,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useNotifications } from "@/hooks/useNotifications";
import { useAppStore } from "@/store/useAppStore";
import { queryKeys } from "@/constants/query-key";
import type { NotificationItem, NotificationType } from "@/constants/notification";
import { cn } from "@/lib/utils";

interface NotificationVisualConfig {
  icon: LucideIcon;
  iconBgClass: string;
  iconTextClass: string;
}

const NOTIFICATION_VISUAL_MAP: Record<NotificationType, NotificationVisualConfig> = {
  order_assigned: {
    icon: Truck,
    iconBgClass: "bg-purple-100 dark:bg-purple-950/60",
    iconTextClass: "text-purple-600 dark:text-purple-400",
  },
  order_ready_for_pickup: {
    icon: PackageCheck,
    iconBgClass: "bg-sky-100 dark:bg-sky-950/60",
    iconTextClass: "text-sky-600 dark:text-sky-400",
  },
  order_reassigned: {
    icon: RefreshCw,
    iconBgClass: "bg-amber-100 dark:bg-amber-950/60",
    iconTextClass: "text-amber-600 dark:text-amber-400",
  },
  order_confirmed: {
    icon: CheckCircle2,
    iconBgClass: "bg-emerald-100 dark:bg-emerald-950/60",
    iconTextClass: "text-emerald-600 dark:text-emerald-400",
  },
  order_processing: {
    icon: Package,
    iconBgClass: "bg-indigo-100 dark:bg-indigo-950/60",
    iconTextClass: "text-indigo-600 dark:text-indigo-400",
  },
  order_shipped: {
    icon: PackageCheck,
    iconBgClass: "bg-purple-100 dark:bg-purple-950/60",
    iconTextClass: "text-purple-600 dark:text-purple-400",
  },
  order_out_for_delivery: {
    icon: Truck,
    iconBgClass: "bg-sky-100 dark:bg-sky-950/60",
    iconTextClass: "text-sky-600 dark:text-sky-400",
  },
  order_delivered: {
    icon: CheckCircle2,
    iconBgClass: "bg-emerald-100 dark:bg-emerald-950/60",
    iconTextClass: "text-emerald-600 dark:text-emerald-400",
  },
  order_cancelled: {
    icon: XCircle,
    iconBgClass: "bg-red-100 dark:bg-red-950/60",
    iconTextClass: "text-red-600 dark:text-red-400",
  },
  order_returned: {
    icon: RotateCcw,
    iconBgClass: "bg-orange-100 dark:bg-orange-950/60",
    iconTextClass: "text-orange-600 dark:text-orange-400",
  },
  order_refunded: {
    icon: RotateCcw,
    iconBgClass: "bg-emerald-100 dark:bg-emerald-950/60",
    iconTextClass: "text-emerald-600 dark:text-emerald-400",
  },
  refund_failed: {
    icon: AlertTriangle,
    iconBgClass: "bg-red-100 dark:bg-red-950/60",
    iconTextClass: "text-red-600 dark:text-red-400",
  },
  new_order_placed: {
    icon: ShoppingBag,
    iconBgClass: "bg-primary/10",
    iconTextClass: "text-primary",
  },
  payment_failed: {
    icon: AlertTriangle,
    iconBgClass: "bg-red-100 dark:bg-red-950/60",
    iconTextClass: "text-red-600 dark:text-red-400",
  },
};

const emptySubscribe = () => () => {};

export function NotificationBell() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const user = useAppStore((state) => state.user);
  const isAuthenticated = mounted && Boolean(user?._id);

  const {
    notifications,
    unreadCount,
    isLoading,
    isError,
    refetch,
    dismissNotification,
    dismissAllNotifications,
    isDismissingAll,
  } = useNotifications(isAuthenticated);

  if (!isAuthenticated) {
    return null;
  }

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) {
      refetch();
    }
  };

  const handleNotificationClick = (item: NotificationItem) => {
    dismissNotification(item._id);
    setOpen(false);
    if (item.action_url) {
      if (item.action_url.startsWith("/delivery")) {
        queryClient.invalidateQueries({ queryKey: [queryKeys.deliveryOrders] });
        queryClient.invalidateQueries({ queryKey: [queryKeys.deliveryStats] });
      } else if (item.action_url.startsWith("/admin")) {
        queryClient.invalidateQueries({ queryKey: [queryKeys.adminOrders] });
        queryClient.invalidateQueries({ queryKey: [queryKeys.adminOverview] });
      } else if (item.action_url.startsWith("/customer")) {
        queryClient.invalidateQueries({ queryKey: [queryKeys.customerOrders] });
      }
      router.push(item.action_url);
    }
  };

  return (
    <NotificationPanelPrimitive.Root
      open={open}
      onOpenChange={handleOpenChange}
      modal={false}
    >
      <NotificationPanelPrimitive.Trigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={
              unreadCount > 0
                ? `Notifications (${unreadCount} unread)`
                : "Notifications"
            }
            className="relative h-8 w-8 rounded-full hover:bg-muted transition-colors"
          />
        }
      >
        <Bell className="h-4 w-4 text-foreground" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-background">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </NotificationPanelPrimitive.Trigger>

      <NotificationPanelPrimitive.Portal>
        <NotificationPanelPrimitive.Popup
          aria-label="Notifications"
          className={cn(
            "fixed top-15 sm:top-16 right-2 sm:right-4 z-50 w-[calc(100vw-1rem)] sm:w-96 overflow-hidden rounded-2xl border bg-popover text-popover-foreground shadow-xl ring-1 ring-foreground/10 outline-none",
            "origin-top-right transition-[opacity,translate,scale] duration-200 ease-out",
            "data-starting-style:opacity-0 data-starting-style:translate-x-4 data-starting-style:-translate-y-2 data-starting-style:scale-95",
            "data-ending-style:opacity-0 data-ending-style:translate-x-4 data-ending-style:-translate-y-2 data-ending-style:scale-95"
          )}
        >
          <div className="flex items-center justify-between gap-2 border-b bg-muted/30 px-4 py-3">
            <div className="flex items-center gap-2">
              <NotificationPanelPrimitive.Title className="text-sm font-bold text-foreground">
                Notifications
              </NotificationPanelPrimitive.Title>
              {unreadCount > 0 && (
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary">
                  {unreadCount}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              {notifications.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  disabled={isDismissingAll}
                  onClick={() => dismissAllNotifications()}
                  className="h-7 rounded-lg px-2 text-[11px] font-semibold text-muted-foreground hover:text-foreground"
                >
                  <CheckCheck className="mr-1 h-3.5 w-3.5" />
                  Clear all
                </Button>
              )}
              <NotificationPanelPrimitive.Close
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label="Close notifications"
                    className="h-7 w-7 rounded-lg text-muted-foreground hover:text-foreground"
                  />
                }
              >
                <X className="h-3.5 w-3.5" />
              </NotificationPanelPrimitive.Close>
            </div>
          </div>

          <div className="max-h-[min(24rem,calc(100vh-8.5rem))] overflow-y-auto divide-y divide-border/70">
            {isLoading ? (
              <div className="space-y-3 p-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-start gap-3">
                    <Skeleton className="h-9 w-9 shrink-0 rounded-xl" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-3.5 w-2/3 rounded" />
                      <Skeleton className="h-3 w-full rounded" />
                      <Skeleton className="h-2.5 w-1/3 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : isError ? (
              <div className="flex flex-col items-center justify-center gap-2 px-6 py-10 text-center">
                <AlertTriangle className="h-6 w-6 text-destructive" />
                <p className="text-xs font-semibold text-foreground">
                  Couldn&apos;t load notifications
                </p>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => refetch()}
                  className="mt-1 rounded-lg"
                >
                  Retry
                </Button>
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 px-6 py-10 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                  <BellOff className="h-5 w-5" />
                </div>
                <p className="text-sm font-bold text-foreground">All caught up</p>
                <p className="text-xs text-muted-foreground max-w-[220px]">
                  New order updates and assignments will appear here automatically.
                </p>
              </div>
            ) : (
              notifications.map((item) => {
                const visual =
                  NOTIFICATION_VISUAL_MAP[item.type] ?? NOTIFICATION_VISUAL_MAP.order_assigned;
                const Icon = visual.icon;
                const relativeTime = item.createdAt
                  ? formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })
                  : "Just now";

                return (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => handleNotificationClick(item)}
                    className="group flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none"
                  >
                    <div
                      className={cn(
                        "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                        visual.iconBgClass,
                        visual.iconTextClass
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </div>

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-bold text-foreground">
                          {item.title}
                        </p>
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                      </div>
                      <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {item.message}
                      </p>
                      <p className="pt-0.5 text-[10px] font-medium text-muted-foreground/80">
                        {relativeTime}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </NotificationPanelPrimitive.Popup>
      </NotificationPanelPrimitive.Portal>
    </NotificationPanelPrimitive.Root>
  );
}
