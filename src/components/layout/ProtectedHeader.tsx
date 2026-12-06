"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { useAppStore } from "@/store/useAppStore";
import { getInitials } from "@/lib/utils";

export function ProtectedHeader() {
  const pathname = usePathname();
  const user = useAppStore((state) => state.user);
  const initials = getInitials(user?.name);
  const avatarUrl = user?.profile_picture || user?.image || user?.avatar;
  const isAdminRoute = pathname.startsWith("/admin");
  const isDeliveryRoute = pathname.startsWith("/delivery");
  const portalLabel = isAdminRoute
    ? "Admin Portal"
    : isDeliveryRoute
      ? "Delivery Hub"
      : "Workspace";
  const portalHref = isAdminRoute ? "/admin" : isDeliveryRoute ? "/delivery" : "/";

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-surface-outline bg-surface-base/95 px-3 sm:px-4 backdrop-blur-md">
      <div className="flex items-center gap-2.5 min-w-0">
        <SidebarTrigger className="-ml-1 shrink-0" />
        <Link
          href={portalHref}
          className="text-xs sm:text-sm font-bold tracking-tight text-primary truncate"
        >
          {portalLabel}
        </Link>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        {user && <NotificationBell />}
        {user && (
          <div className="flex items-center gap-2 min-w-0">
            <div
              title={user.name}
              className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold text-xs ring-1 ring-primary/20 overflow-hidden"
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={user.name || "User Avatar"}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="tracking-tighter select-none">{initials}</span>
              )}
            </div>

            <span className="hidden sm:inline text-sm font-semibold text-foreground truncate max-w-[140px] md:max-w-[200px]">
              {user.name}
            </span>
          </div>
        )}
      </div>
    </header>
  );
}
