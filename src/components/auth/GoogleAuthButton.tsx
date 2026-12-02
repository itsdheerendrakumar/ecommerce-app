"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useGoogleLogin, useGoogleOAuth } from "@react-oauth/google";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { queryKeys } from "@/constants/query-key";
import { authenticateWithGoogle } from "@/lib/client-api/auth";
import type {
  PendingGoogleSignup,
  UserProfile,
} from "@/lib/client-api/auth/types";
import { useAppStore } from "@/store/useAppStore";

export function useGoogleAuthSuccess() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const setUser = useAppStore((state) => state.setUser);

  return useCallback(
    (user: UserProfile, message: string) => {
      setUser(user);
      queryClient.setQueryData([queryKeys.me], { user });
      queryClient.invalidateQueries({ queryKey: [queryKeys.me] });
      toast.success(message);
      const target =
        user.role === "admin"
          ? "/admin/dashboard"
          : user.role === "delivery-partner"
            ? "/delivery"
            : "/";
      router.push(target);
      router.refresh();
    },
    [queryClient, router, setUser]
  );
}

interface GoogleAuthButtonProps {
  mode: "login" | "signup";
  rememberMe?: boolean;
  disabled?: boolean;
  onNeedsProfile: (pending: PendingGoogleSignup) => void;
  onPendingChange?: (pending: boolean) => void;
}

export function GoogleAuthButton({
  mode,
  rememberMe = true,
  disabled = false,
  onNeedsProfile,
  onPendingChange,
}: GoogleAuthButtonProps) {
  const { clientId, scriptLoadedSuccessfully } = useGoogleOAuth();
  const [isPopupActive, setIsPopupActive] = useState(false);
  const handleAuthSuccess = useGoogleAuthSuccess();

  const googleMutation = useMutation({
    mutationFn: authenticateWithGoogle,
    onSuccess: (result) => {
      if (result.status === "authenticated") {
        handleAuthSuccess(
          result.user,
          mode === "signup"
            ? "Welcome back! Signed in with Google."
            : "Signed in with Google successfully!"
        );
        return;
      }
      onNeedsProfile({
        idToken: result.idToken,
        rememberMe: result.rememberMe,
        profile: result.profile,
      });
    },
    onError: (error: unknown) => {
      const apiMessage =
        (error as { response?: { data?: { message?: string } } })?.response
          ?.data?.message ||
        (error as Error)?.message ||
        "Google authentication failed. Please try again.";
      toast.error(apiMessage);
    },
  });

  const isBusy = isPopupActive || googleMutation.isPending;

  useEffect(() => {
    onPendingChange?.(isBusy);
  }, [isBusy, onPendingChange]);

  // Google's GIS SDK can miss popup_closed callbacks under strict browser COOP/extensions.
  // Reset popup loading state when window regains focus without receiving an OAuth callback.
  useEffect(() => {
    if (!isPopupActive) return;

    let sawBlur = false;
    let resetTimer: ReturnType<typeof setTimeout> | null = null;

    const scheduleReset = () => {
      if (resetTimer) clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        setIsPopupActive(false);
      }, 400);
    };

    const handleBlur = () => {
      sawBlur = true;
      if (resetTimer) {
        clearTimeout(resetTimer);
        resetTimer = null;
      }
    };

    const handleFocus = () => {
      scheduleReset();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        scheduleReset();
      }
    };

    const fallbackTimer = setTimeout(() => {
      if (!sawBlur && document.hasFocus()) {
        setIsPopupActive(false);
      }
    }, 2000);

    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      if (resetTimer) clearTimeout(resetTimer);
      clearTimeout(fallbackTimer);
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [isPopupActive]);

  const startGoogleLogin = useGoogleLogin({
    flow: "auth-code",
    select_account: true,
    onSuccess: (codeResponse) => {
      setIsPopupActive(false);
      if (!codeResponse?.code) {
        toast.error("Google did not return an authorization code.");
        return;
      }
      googleMutation.mutate({
        code: codeResponse.code,
        rememberMe,
      });
    },
    onError: (errorResponse) => {
      setIsPopupActive(false);
      if (errorResponse?.error === "access_denied") {
        toast.info("Google sign-in was cancelled.");
        return;
      }
      toast.error(
        errorResponse?.error_description ||
          "Google sign-in failed. Please try again."
      );
    },
    onNonOAuthError: (nonOAuthError) => {
      setIsPopupActive(false);
      if (nonOAuthError.type === "popup_failed_to_open") {
        toast.error(
          "Popup was blocked by your browser. Please allow popups and try again."
        );
      } else if (nonOAuthError.type === "unknown") {
        toast.error("Unable to complete Google sign-in. Please try again.");
      }
    },
  });

  const handleClick = () => {
    if (!clientId || clientId === "unconfigured") {
      toast.error(
        "Google Sign-In is not configured. Please check NEXT_PUBLIC_GOOGLE_CLIENT_ID."
      );
      return;
    }

    if (!scriptLoadedSuccessfully) {
      toast.error(
        "Google Sign-In is still loading or blocked by your browser. Please try again."
      );
      return;
    }

    setIsPopupActive(true);
    startGoogleLogin();
  };

  return (
    <button
      type="button"
      disabled={disabled || isBusy}
      onClick={handleClick}
      className="w-full h-11.5 flex items-center justify-center gap-2.5 rounded-xl border border-border bg-background hover:bg-muted text-foreground text-sm font-semibold transition-all shadow-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {isBusy ? (
        <>
          <Loader2 className="size-4.5 animate-spin" />
          <span>
            {googleMutation.isPending
              ? "Verifying with Google..."
              : "Connecting to Google..."}
          </span>
        </>
      ) : (
        <>
          <svg className="size-4.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.14z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.16 0 9.97 0 12c0 2.03.45 3.84 1.25 5.42l4.03-3.15z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
            />
          </svg>
          <span>Continue with Google</span>
        </>
      )}
    </button>
  );
}
