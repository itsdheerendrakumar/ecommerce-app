"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Mail,
  MailCheck,
  Clock,
  Inbox,
  ArrowLeft,
  ArrowRight,
  Loader2,
  AlertCircle,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { forgotPassword } from "@/lib/client-api/auth";
import {
  forgotPasswordSchema,
  type ForgotPasswordFormData,
} from "@/lib/validations/auth";
import { useAppStore } from "@/store/useAppStore";
import { getApiErrorMessage, getAuthInputClasses } from "./auth-form-utils";

const RESEND_COOLDOWN_SECONDS = 60;

export function ForgotPasswordForm() {
  const router = useRouter();
  const { user } = useAppStore();
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const resetRequestMutation = useMutation({
    mutationFn: forgotPassword,
    onSuccess: (res, variables) => {
      setSubmittedEmail(variables.email.trim().toLowerCase());
      setCooldown(RESEND_COOLDOWN_SECONDS);
      toast.success(
        res?.message || "If an account exists, a reset link has been sent."
      );
    },
    onError: (error: unknown) => {
      toast.error(
        getApiErrorMessage(error, "Unable to process request. Please try again.")
      );
    },
  });

  useEffect(() => {
    if (user) router.push("/");
  }, [user, router]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  if (submittedEmail) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="w-full space-y-6"
      >
        <div className="space-y-3 text-left">
          <div className="flex items-center gap-3">
            <div className="size-12 rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/25 flex items-center justify-center shadow-xs">
              <MailCheck className="size-6" />
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
              Reset link sent
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Check your inbox
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            If an account exists for{" "}
            <span className="inline-block font-semibold text-foreground bg-muted px-2 py-0.5 rounded-md border border-border/70">
              {submittedEmail}
            </span>
            , we&apos;ve sent instructions to reset your password.
          </p>
        </div>

        <div className="rounded-2xl border border-border/80 bg-card p-4 sm:p-5 shadow-xs space-y-3.5">
          <div className="flex items-start gap-3">
            <div className="size-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
              <Clock className="size-4" />
            </div>
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-foreground">
                Expires in 15 minutes
              </p>
              <p className="text-xs text-muted-foreground">
                Use the button in your email soon — the link only works once.
              </p>
            </div>
          </div>

          <div className="border-t border-border/60" />

          <div className="flex items-start gap-3">
            <div className="size-8 rounded-lg bg-muted text-muted-foreground flex items-center justify-center shrink-0 mt-0.5">
              <Inbox className="size-4" />
            </div>
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-foreground">
                Didn&apos;t receive the email?
              </p>
              <p className="text-xs text-muted-foreground">
                Check your spam or promotions folder, or resend after the timer ends.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          <Link
            href="/login"
            className="w-full h-12 rounded-xl bg-primary text-primary-foreground font-semibold text-sm shadow-lg shadow-primary/25 hover:bg-primary/90 hover:shadow-primary/35 transition-all flex items-center justify-center gap-2"
          >
            <ArrowLeft className="size-4" />
            <span>Back to Sign In</span>
          </Link>

          <button
            type="button"
            disabled={cooldown > 0 || resetRequestMutation.isPending}
            onClick={() => resetRequestMutation.mutate({ email: submittedEmail })}
            className="w-full h-11 rounded-xl border border-border bg-background hover:bg-muted text-foreground text-sm font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-55 cursor-pointer disabled:cursor-not-allowed"
          >
            {resetRequestMutation.isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>Resending email...</span>
              </>
            ) : (
              <>
                <RotateCcw className="size-4" />
                <span>
                  {cooldown > 0 ? `Resend email in ${cooldown}s` : "Resend reset email"}
                </span>
              </>
            )}
          </button>
        </div>

        <p className="text-center text-xs text-muted-foreground pt-1">
          Entered the wrong email?{" "}
          <button
            type="button"
            onClick={() => setSubmittedEmail(null)}
            className="font-semibold text-primary hover:underline underline-offset-4 cursor-pointer"
          >
            Try another address
          </button>
        </p>
      </motion.div>
    );
  }

  return (
    <div className="w-full space-y-5">
      <div className="space-y-1.5 text-left">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
          Forgot password?
        </h1>
        <p className="text-sm text-muted-foreground">
          Enter your account email and we&apos;ll send you a secure reset link.
        </p>
      </div>

      <form
        onSubmit={handleSubmit((data) => resetRequestMutation.mutate(data))}
        className="space-y-4"
      >
        <div className="space-y-1.5">
          <Label htmlFor="forgot-email">Email Address</Label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground">
              <Mail className="size-4" />
            </div>
            <input
              id="forgot-email"
              type="email"
              placeholder="Enter your email"
              autoComplete="email"
              disabled={resetRequestMutation.isPending}
              {...register("email")}
              className={getAuthInputClasses(Boolean(errors.email))}
            />
          </div>
          {errors.email && (
            <motion.p
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-xs text-destructive flex items-center gap-1 font-medium mt-1"
            >
              <AlertCircle className="size-3.5" />
              {errors.email.message}
            </motion.p>
          )}
        </div>

        <motion.button
          type="submit"
          disabled={resetRequestMutation.isPending}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          className="w-full h-12 mt-2 rounded-xl bg-primary text-primary-foreground font-semibold text-sm shadow-lg shadow-primary/25 hover:bg-primary/90 hover:shadow-primary/35 transition-all flex items-center justify-center gap-2 outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          {resetRequestMutation.isPending ? (
            <>
              <Loader2 className="size-4.5 animate-spin" />
              <span>Sending reset link...</span>
            </>
          ) : (
            <>
              <span>Send Reset Link</span>
              <ArrowRight className="size-4" />
            </>
          )}
        </motion.button>

        <p className="text-center text-xs text-muted-foreground pt-3">
          Remembered your password?{" "}
          <Link
            href="/login"
            className="font-semibold text-primary hover:underline underline-offset-4"
          >
            Back to sign in
          </Link>
        </p>
      </form>
    </div>
  );
}
