"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Loader2,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { queryKeys } from "@/constants/query-key";
import { resetPassword } from "@/lib/client-api/auth";
import {
  resetPasswordSchema,
  type ResetPasswordFormData,
} from "@/lib/validations/auth";
import { useAppStore } from "@/store/useAppStore";
import { PasswordStrengthMeter } from "./PasswordStrengthMeter";
import { getApiErrorMessage, getAuthInputClasses } from "./auth-form-utils";

interface ResetPasswordFormProps {
  token: string;
  isTokenValid: boolean;
}

const PASSWORD_FIELDS = [
  {
    name: "newPassword",
    id: "reset-new-password",
    label: "New Password",
    placeholder: "Create a strong password",
    autoComplete: "new-password",
  },
  {
    name: "confirmPassword",
    id: "reset-confirm-password",
    label: "Confirm Password",
    placeholder: "Re-enter your new password",
    autoComplete: "new-password",
  },
] as const;

export function ResetPasswordForm({
  token,
  isTokenValid,
}: ResetPasswordFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const clearUser = useAppStore((state) => state.clearUser);
  const [tokenInvalid, setTokenInvalid] = useState(!isTokenValid);
  const [resetDone, setResetDone] = useState(false);
  const [redirectSeconds, setRedirectSeconds] = useState(4);
  const [visibleFields, setVisibleFields] = useState({
    newPassword: false,
    confirmPassword: false,
  });

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      token,
      newPassword: "",
      confirmPassword: "",
    },
  });

  const newPasswordValue = useWatch({ control, name: "newPassword" }) || "";

  const resetMutation = useMutation({
    mutationFn: resetPassword,
    onSuccess: (res) => {
      clearUser();
      queryClient.removeQueries({ queryKey: [queryKeys.me] });
      toast.success(res?.message || "Password reset successfully. Please sign in.");
      setResetDone(true);
    },
    onError: (error: unknown) => {
      const message = getApiErrorMessage(
        error,
        "Unable to reset password. Please try again."
      );
      if (message.toLowerCase().includes("invalid or has expired")) {
        setTokenInvalid(true);
      }
      toast.error(message);
    },
  });

  useEffect(() => {
    if (!resetDone) return;
    if (redirectSeconds <= 0) {
      router.push("/login");
      return;
    }
    const timer = setTimeout(() => setRedirectSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resetDone, redirectSeconds, router]);

  if (resetDone) {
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
              <ShieldCheck className="size-6" />
            </div>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
              Password updated
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            All set to sign in
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Your password has been changed successfully. Use your new password to
            access your Ecommerce account.
          </p>
        </div>

        <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-xs text-xs text-muted-foreground">
          Redirecting you to sign in automatically in{" "}
          <span className="font-semibold text-foreground">{redirectSeconds}s</span>...
        </div>

        <Link
          href="/login"
          className="w-full h-12 rounded-xl bg-primary text-primary-foreground font-semibold text-sm shadow-lg shadow-primary/25 hover:bg-primary/90 hover:shadow-primary/35 transition-all flex items-center justify-center gap-2"
        >
          <span>Continue to Sign In</span>
          <ArrowRight className="size-4" />
        </Link>
      </motion.div>
    );
  }

  if (tokenInvalid) {
    return (
      <div className="w-full space-y-6">
        <div className="space-y-2 text-left">
          <div className="size-11 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mb-3">
            <AlertCircle className="size-6" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Reset link expired
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            This password reset link is invalid, has already been used, or has
            expired. Please request a new link to continue.
          </p>
        </div>

        <div className="space-y-3">
          <Link
            href="/forgot-password"
            className="w-full h-12 rounded-xl bg-primary text-primary-foreground font-semibold text-sm shadow-lg shadow-primary/25 hover:bg-primary/90 transition-all flex items-center justify-center gap-2"
          >
            <span>Request New Reset Link</span>
            <ArrowRight className="size-4" />
          </Link>

          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground pt-1"
          >
            <ArrowLeft className="size-3.5" />
            Back to sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-5">
      <div className="space-y-1.5 text-left">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
          Set new password
        </h1>
        <p className="text-sm text-muted-foreground">
          Choose a strong password for your Ecommerce account.
        </p>
      </div>

      <form
        onSubmit={handleSubmit((data) => resetMutation.mutate(data))}
        className="space-y-4"
      >
        <input type="hidden" {...register("token")} />

        {PASSWORD_FIELDS.map((field) => {
          const isShown = visibleFields[field.name];
          const fieldError = errors[field.name];

          return (
            <div key={field.name} className="space-y-1.5">
              <Label htmlFor={field.id}>{field.label}</Label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground">
                  <Lock className="size-4" />
                </div>
                <input
                  id={field.id}
                  type={isShown ? "text" : "password"}
                  placeholder={field.placeholder}
                  autoComplete={field.autoComplete}
                  disabled={resetMutation.isPending}
                  {...register(field.name)}
                  className={getAuthInputClasses(Boolean(fieldError), true)}
                />
                <button
                  type="button"
                  disabled={resetMutation.isPending}
                  onClick={() =>
                    setVisibleFields((prev) => ({
                      ...prev,
                      [field.name]: !prev[field.name],
                    }))
                  }
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-muted-foreground hover:text-foreground transition-colors"
                  title={isShown ? "Hide password" : "Show password"}
                >
                  {isShown ? (
                    <EyeOff className="size-4.5" />
                  ) : (
                    <Eye className="size-4.5" />
                  )}
                </button>
              </div>
              {fieldError && (
                <motion.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-xs text-destructive flex items-center gap-1 font-medium mt-1"
                >
                  <AlertCircle className="size-3.5" />
                  {fieldError.message}
                </motion.p>
              )}
              {field.name === "newPassword" && (
                <PasswordStrengthMeter password={newPasswordValue} />
              )}
            </div>
          );
        })}

        <motion.button
          type="submit"
          disabled={resetMutation.isPending}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          className="w-full h-12 mt-2 rounded-xl bg-primary text-primary-foreground font-semibold text-sm shadow-lg shadow-primary/25 hover:bg-primary/90 hover:shadow-primary/35 transition-all flex items-center justify-center gap-2 outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          {resetMutation.isPending ? (
            <>
              <Loader2 className="size-4.5 animate-spin" />
              <span>Updating password...</span>
            </>
          ) : (
            <>
              <span>Reset Password</span>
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
