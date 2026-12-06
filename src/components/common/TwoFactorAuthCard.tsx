"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Mail,
  RotateCcw,
  Shield,
} from "lucide-react";
import { toast } from "sonner";
import { queryKeys } from "@/constants/query-key";
import { useMe } from "@/hooks/useMe";
import { useAppStore } from "@/store/useAppStore";
import {
  disableMfa,
  initiateMfaSetup,
  verifyMfaSetup,
} from "@/lib/client-api/auth";
import type { MfaChallengeData } from "@/lib/client-api/auth/types";
import { OtpInput } from "@/components/auth/OtpInput";
import { getApiErrorMessage } from "@/components/auth/auth-form-utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function TwoFactorAuthCard() {
  const queryClient = useQueryClient();
  const { user } = useMe();
  const setUser = useAppStore((state) => state.setUser);

  const isMfaEnabled = Boolean(user?.mfaEnabled);

  const [pendingSetup, setPendingSetup] = useState<MfaChallengeData | null>(null);
  const [setupOtp, setSetupOtp] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [confirmDisable, setConfirmDisable] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const initiateSetupMutation = useMutation({
    mutationFn: initiateMfaSetup,
    onSuccess: (challenge) => {
      setPendingSetup(challenge);
      setSetupOtp("");
      setConfirmDisable(false);
      setErrorMessage(null);
      setCooldown(challenge.resendCooldownSeconds);
      toast.success("Verification code sent to your email.");
    },
    onError: (error: unknown) => {
      const msg = getApiErrorMessage(
        error,
        "Unable to start two-factor authentication setup."
      );
      setErrorMessage(msg);
      toast.error(msg);
    },
  });

  const verifySetupMutation = useMutation({
    mutationFn: verifyMfaSetup,
    onSuccess: () => {
      if (user) {
        setUser({ ...user, mfaEnabled: true });
      }
      queryClient.invalidateQueries({ queryKey: [queryKeys.me] });
      setPendingSetup(null);
      setSetupOtp("");
      setErrorMessage(null);
      setCooldown(0);
      toast.success("Email two-factor authentication enabled!");
    },
    onError: (error: unknown) => {
      const status = (error as { response?: { status?: number } })?.response?.status;
      const msg = getApiErrorMessage(
        error,
        "Invalid or expired verification code."
      );
      setErrorMessage(msg);
      toast.error(msg);
      if (status === 429) {
        setPendingSetup(null);
        setSetupOtp("");
      }
    },
  });

  const disableMutation = useMutation({
    mutationFn: disableMfa,
    onSuccess: () => {
      if (user) {
        setUser({ ...user, mfaEnabled: false });
      }
      queryClient.invalidateQueries({ queryKey: [queryKeys.me] });
      setConfirmDisable(false);
      setErrorMessage(null);
      toast.success("Two-factor authentication disabled.");
    },
    onError: (error: unknown) => {
      const msg = getApiErrorMessage(
        error,
        "Failed to disable two-factor authentication."
      );
      setErrorMessage(msg);
      toast.error(msg);
    },
  });

  const isBusy =
    initiateSetupMutation.isPending ||
    verifySetupMutation.isPending ||
    disableMutation.isPending;

  const handleToggle = () => {
    if (isBusy) return;
    setErrorMessage(null);

    if (isMfaEnabled) {
      setConfirmDisable((prev) => !prev);
      return;
    }

    if (pendingSetup) {
      setPendingSetup(null);
      setSetupOtp("");
      return;
    }

    initiateSetupMutation.mutate();
  };

  const handleVerifySetup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingSetup) return;
    if (setupOtp.length !== 6) {
      setErrorMessage("Please enter the 6-digit verification code.");
      return;
    }
    setErrorMessage(null);
    verifySetupMutation.mutate({
      mfaToken: pendingSetup.mfaToken,
      otp: setupOtp,
    });
  };

  return (
    <Card className="rounded-2xl border shadow-xs">
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Shield className="w-4 h-4 text-primary" /> Two-Factor Authentication (2FA)
        </CardTitle>
        <span
          className={cn(
            "px-2.5 py-1 text-[11px] font-bold rounded-full border shrink-0",
            isMfaEnabled
              ? "bg-success-soft text-success border-success-border/60"
              : "bg-muted text-muted-foreground border-border"
          )}
        >
          {isMfaEnabled ? "Enabled" : "Off"}
        </span>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 border rounded-xl bg-muted/20">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
              <Mail className="w-4 h-4" />
            </div>
            <div>
              <p className="font-semibold text-sm">Email Verification Code (OTP)</p>
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                Receive a 6-digit one-time code via email when signing in with
                your password. Google Sign-In skips this step.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={isMfaEnabled || Boolean(pendingSetup)}
            aria-label="Toggle Email Two-Factor Authentication"
            disabled={isBusy}
            onClick={handleToggle}
            className={cn(
              "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed self-end sm:self-center",
              isMfaEnabled
                ? "bg-primary border-primary"
                : pendingSetup
                ? "bg-primary/60 border-primary/60"
                : "bg-muted border-border"
            )}
          >
            {initiateSetupMutation.isPending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-primary mx-auto" />
            ) : (
              <span
                className={cn(
                  "inline-block h-5 w-5 rounded-full bg-background shadow-sm transition-transform",
                  isMfaEnabled || pendingSetup ? "translate-x-6" : "translate-x-1"
                )}
              />
            )}
          </button>
        </div>

        {errorMessage && (
          <div className="p-3 text-xs rounded-xl bg-destructive/10 border border-destructive/20 text-destructive font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {pendingSetup && !isMfaEnabled && (
          <form
            onSubmit={handleVerifySetup}
            className="space-y-4 p-4 rounded-xl border border-primary/20 bg-primary/5"
          >
            <div className="space-y-1">
              <p className="text-xs font-semibold text-foreground">
                Confirm your email to activate 2FA
              </p>
              <p className="text-xs text-muted-foreground">
                Enter the 6-digit code sent to{" "}
                <span className="font-semibold text-foreground">
                  {pendingSetup.maskedEmail}
                </span>
                .
              </p>
            </div>

            <div className="max-w-xs">
              <OtpInput
                value={setupOtp}
                onChange={(val) => {
                  setSetupOtp(val);
                  if (errorMessage) setErrorMessage(null);
                }}
                disabled={isBusy}
                hasError={Boolean(errorMessage)}
                idPrefix="setup-mfa-otp"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="submit"
                size="sm"
                disabled={isBusy || setupOtp.length !== 6}
                className="rounded-xl font-semibold gap-1.5"
              >
                {verifySetupMutation.isPending ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Verify & Enable
                  </>
                )}
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={cooldown > 0 || isBusy}
                onClick={() => initiateSetupMutation.mutate()}
                className="rounded-xl text-xs gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend Code"}
              </Button>

              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={isBusy}
                onClick={() => {
                  setPendingSetup(null);
                  setSetupOtp("");
                  setErrorMessage(null);
                }}
                className="rounded-xl text-xs text-muted-foreground"
              >
                Cancel
              </Button>
            </div>
          </form>
        )}

        {confirmDisable && isMfaEnabled && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-destructive/25 bg-destructive/5">
            <p className="text-xs text-foreground font-medium">
              Turn off email two-factor authentication for your password logins?
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                size="sm"
                variant="destructive"
                disabled={disableMutation.isPending}
                onClick={() => disableMutation.mutate()}
                className="rounded-xl text-xs font-semibold"
              >
                {disableMutation.isPending ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" />
                    Disabling...
                  </>
                ) : (
                  "Confirm Disable"
                )}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={disableMutation.isPending}
                onClick={() => setConfirmDisable(false)}
                className="rounded-xl text-xs"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
