"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Clock,
  Loader2,
  MailCheck,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { queryKeys } from "@/constants/query-key";
import {
  getProfile,
  resendLoginMfa,
  verifyLoginMfa,
} from "@/lib/client-api/auth";
import type {
  MfaChallengeData,
  UserProfile,
} from "@/lib/client-api/auth/types";
import { OtpInput } from "./OtpInput";
import { getApiErrorMessage } from "./auth-form-utils";

interface MfaVerifyFormProps {
  challenge: MfaChallengeData;
  onBack: () => void;
  onVerified: (user: UserProfile) => void;
}

export function MfaVerifyForm({
  challenge,
  onBack,
  onVerified,
}: MfaVerifyFormProps) {
  const queryClient = useQueryClient();
  const [challengeState, setChallengeState] = useState<MfaChallengeData>(challenge);
  const [otp, setOtp] = useState("");
  const [cooldown, setCooldown] = useState(challenge.resendCooldownSeconds);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const verifyMutation = useMutation({
    mutationFn: async (code: string) => {
      await verifyLoginMfa({
        mfaToken: challengeState.mfaToken,
        otp: code,
      });
      const profile = await queryClient.fetchQuery({
        queryKey: [queryKeys.me],
        queryFn: getProfile,
        staleTime: 0,
      });
      const loggedInUser = profile.user ?? profile.data?.data ?? null;
      if (!loggedInUser) {
        throw new Error("Unable to fetch user profile");
      }
      return loggedInUser;
    },
    onSuccess: (loggedInUser) => {
      setErrorMessage(null);
      onVerified(loggedInUser);
    },
    onError: (error: unknown) => {
      const status = (error as { response?: { status?: number } })?.response?.status;
      const msg = getApiErrorMessage(
        error,
        "Invalid or expired verification code"
      );
      setErrorMessage(msg);
      toast.error(msg);

      if (status === 429 || msg.toLowerCase().includes("sign in again")) {
        onBack();
      }
    },
  });

  const resendMutation = useMutation({
    mutationFn: () => resendLoginMfa({ mfaToken: challengeState.mfaToken }),
    onSuccess: (nextChallenge) => {
      setChallengeState(nextChallenge);
      setOtp("");
      setErrorMessage(null);
      setCooldown(nextChallenge.resendCooldownSeconds);
      toast.success("A new verification code has been sent to your email.");
    },
    onError: (error: unknown) => {
      const msg = getApiErrorMessage(
        error,
        "Unable to resend verification code. Please try again."
      );
      toast.error(msg);
      if (msg.toLowerCase().includes("sign in again")) {
        onBack();
      }
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      setErrorMessage("Please enter the full 6-digit verification code.");
      return;
    }
    setErrorMessage(null);
    verifyMutation.mutate(otp);
  };

  const isBusy = verifyMutation.isPending || resendMutation.isPending;
  const expiryMinutes = Math.max(
    1,
    Math.round(challengeState.expiresInSeconds / 60)
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="w-full space-y-5"
    >
      <div className="space-y-2 text-left">
        <button
          type="button"
          onClick={onBack}
          disabled={isBusy}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer disabled:opacity-50"
        >
          <ArrowLeft className="size-3.5" />
          Back to sign in
        </button>

        <div className="flex items-center gap-2.5 pt-1">
          <div className="size-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
            <ShieldCheck className="size-5" />
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-treatment-panel text-primary">
            <MailCheck className="size-3.5" />
            Two-Factor Verification
          </span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-primary">
          Verify your sign-in
        </h1>
        <p className="text-sm text-medium leading-relaxed">
          Enter the 6-digit verification code we sent to{" "}
          <span className="font-semibold text-foreground">
            {challengeState.maskedEmail}
          </span>
          .
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <OtpInput
            value={otp}
            onChange={(val) => {
              setOtp(val);
              if (errorMessage) setErrorMessage(null);
            }}
            disabled={isBusy}
            hasError={Boolean(errorMessage)}
            idPrefix="login-mfa-otp"
          />

          {errorMessage && (
            <motion.p
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-xs text-destructive flex items-center gap-1.5 font-medium"
            >
              <AlertCircle className="size-3.5 shrink-0" />
              <span>{errorMessage}</span>
            </motion.p>
          )}
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-border/80 bg-surface-dim px-3.5 py-2.5 text-xs text-muted-foreground">
          <Clock className="size-3.5 shrink-0 text-primary" />
          <span>
            Code expires in <strong className="text-foreground">{expiryMinutes} minutes</strong> and can only be used once.
          </span>
        </div>

        <motion.button
          type="submit"
          disabled={isBusy || otp.length !== 6}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          className="w-full h-12 rounded-full bg-primary text-primary-foreground font-semibold text-sm shadow-sm hover:bg-primary-hover active:bg-primary-pressed transition-all flex items-center justify-center gap-2 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          {verifyMutation.isPending ? (
            <>
              <Loader2 className="size-4.5 animate-spin" />
              <span>Verifying code...</span>
            </>
          ) : (
            <>
              <span>Verify & Sign In</span>
              <ArrowRight className="size-4" />
            </>
          )}
        </motion.button>

        <button
          type="button"
          disabled={cooldown > 0 || isBusy}
          onClick={() => resendMutation.mutate()}
          className="w-full h-11 rounded-xl border border-border bg-background hover:bg-muted text-foreground text-sm font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-55 cursor-pointer disabled:cursor-not-allowed"
        >
          {resendMutation.isPending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              <span>Sending new code...</span>
            </>
          ) : (
            <>
              <RotateCcw className="size-4" />
              <span>
                {cooldown > 0
                  ? `Resend code in ${cooldown}s`
                  : "Resend verification code"}
              </span>
            </>
          )}
        </button>
      </form>
    </motion.div>
  );
}
