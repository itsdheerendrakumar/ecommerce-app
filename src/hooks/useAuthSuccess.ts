"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys } from "@/constants/query-key";
import { getRoleHomeRoute } from "@/constants/routes";
import type { UserProfile } from "@/lib/client-api/auth/types";
import { useAppStore } from "@/store/useAppStore";

interface AuthSuccessOptions {
  /** Refetch /api/me in the background when caller only has partial user data. */
  syncProfile?: boolean;
}

export function useAuthSuccess() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const setUser = useAppStore((state) => state.setUser);

  return useCallback(
    (
      user: UserProfile,
      message: string,
      options: AuthSuccessOptions = {}
    ) => {
      const { syncProfile = false } = options;

      setUser(user);
      queryClient.setQueryData([queryKeys.me], { user });
      if (syncProfile) {
        queryClient.invalidateQueries({ queryKey: [queryKeys.me] });
      }

      toast.success(message);
      router.replace(getRoleHomeRoute(user.role));
      router.refresh();
    },
    [queryClient, router, setUser]
  );
}
