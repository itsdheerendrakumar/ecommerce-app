"use client";

import React, { ReactNode, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useMe } from "@/hooks/useMe";
import { useAppStore } from "@/store/useAppStore";
import { getRoleHomeRoute, isRoleAllowedOnPath } from "@/constants/routes";
import { Loader2 } from "lucide-react";

export function ProtectedRouteProvider({ children }: { children: ReactNode }) {
  const { profileQuery, user } = useMe();
  const { setUser, clearUser } = useAppStore();
  const router = useRouter();
  const pathname = usePathname();

  const isUnauthorizedRole = Boolean(user && !isRoleAllowedOnPath(pathname, user.role));

  // Sync profile data to Zustand store once settled
  useEffect(() => {
    if (user) {
      setUser(user);
    } else if (!profileQuery.isFetching && (profileQuery.isError || profileQuery.isSuccess)) {
      clearUser();
    }
  }, [user, profileQuery.isFetching, profileQuery.isError, profileQuery.isSuccess, setUser, clearUser]);

  // Wait for active fetches to settle before redirecting unauthenticated or mismatched-role users
  useEffect(() => {
    if (profileQuery.isFetching) return;

    if (profileQuery.isError || (profileQuery.isSuccess && !user)) {
      router.replace("/");
      return;
    }

    if (user && isUnauthorizedRole) {
      router.replace(getRoleHomeRoute(user.role));
    }
  }, [
    profileQuery.isFetching,
    profileQuery.isError,
    profileQuery.isSuccess,
    user,
    isUnauthorizedRole,
    router,
  ]);

  // Strict conditional rendering: do NOT render protected content until user & role are verified
  if (
    profileQuery.isLoading ||
    (profileQuery.isFetching && !user) ||
    !user ||
    isUnauthorizedRole
  ) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return <>{children}</>;
}
