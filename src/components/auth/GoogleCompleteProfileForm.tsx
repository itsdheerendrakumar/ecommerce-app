"use client";

import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { useMutation } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Mail,
  Phone,
  Sparkles,
  User,
} from "lucide-react";
import { toast } from "sonner";
import {
  googleCompleteFormSchema,
  type GoogleCompleteFormData,
} from "@/lib/validations/auth";
import { completeGoogleSignup } from "@/lib/client-api/auth";
import type { PendingGoogleSignup } from "@/lib/client-api/auth/types";
import { DatePicker } from "@/components/common/DatePicker";
import { Label } from "@/components/ui/label";
import { getInitials } from "@/lib/utils";
import { useAuthSuccess } from "@/hooks/useAuthSuccess";

interface GoogleCompleteProfileFormProps {
  pending: PendingGoogleSignup;
  onCancel: () => void;
}

export function GoogleCompleteProfileForm({
  pending,
  onCancel,
}: GoogleCompleteProfileFormProps) {
  const handleAuthSuccess = useAuthSuccess();

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<GoogleCompleteFormData>({
    resolver: zodResolver(googleCompleteFormSchema),
    defaultValues: {
      name: pending.profile.name || "",
      mobile: "",
      dob: "",
    },
  });

  const completeMutation = useMutation({
    mutationFn: completeGoogleSignup,
    onSuccess: (result) => {
      if (result.status === "authenticated") {
        handleAuthSuccess(
          result.user,
          "Account created with Google successfully!",
          { syncProfile: true }
        );
      }
    },
    onError: (error: unknown) => {
      const status = (error as { response?: { status?: number } })?.response
        ?.status;
      const apiMessage =
        (error as { response?: { data?: { message?: string } } })?.response
          ?.data?.message ||
        (error as Error)?.message ||
        "Failed to complete Google signup. Please try again.";
      toast.error(apiMessage);

      if (status === 401) {
        onCancel();
      }
    },
  });

  const onSubmit = (data: GoogleCompleteFormData) => {
    completeMutation.mutate({
      idToken: pending.idToken,
      rememberMe: pending.rememberMe,
      ...data,
    });
  };

  const getInputClasses = (hasError?: boolean) =>
    `w-full h-11.5 pl-10 pr-3.5 rounded-xl border bg-background text-sm text-foreground transition-all placeholder:text-muted-foreground/50 outline-none disabled:opacity-50 ${
      hasError
        ? "border-destructive focus:border-transparent focus:ring-2 focus:ring-destructive/60"
        : "border-border/80 hover:border-zinc-400 dark:hover:border-zinc-600 focus:border-transparent focus:ring-2 focus:ring-primary/70"
    }`;

  const initials = getInitials(pending.profile.name || pending.profile.email);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="w-full space-y-5"
    >
      <div className="space-y-1.5 text-left">
        <button
          type="button"
          onClick={onCancel}
          disabled={completeMutation.isPending}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer mb-1 disabled:opacity-50"
        >
          <ArrowLeft className="size-3.5" />
          Back / Use a different account
        </button>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
          Complete your profile
        </h1>
        <p className="text-sm text-muted-foreground">
          Your Google account is verified. Add your mobile number and date of
          birth to finish creating your Ecommerce account.
        </p>
      </div>

      <div className="flex items-center gap-3.5 p-3.5 rounded-xl border border-emerald-500/25 bg-emerald-500/5">
        <div className="relative size-11 rounded-full overflow-hidden bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0 ring-2 ring-emerald-500/20">
          {pending.profile.picture ? (
            <img
              src={pending.profile.picture}
              alt={pending.profile.name || "Google Profile"}
              className="size-full object-cover"
            />
          ) : (
            <span>{initials}</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="text-sm font-semibold text-foreground truncate">
              {pending.profile.name || "Google Account"}
            </p>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
              <CheckCircle2 className="size-3" />
              Verified
            </span>
          </div>
          <p className="text-xs text-muted-foreground truncate">
            {pending.profile.email}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="google-signup-name">Full Name</Label>
            <span className="text-[11px] text-muted-foreground">
              From Google
            </span>
          </div>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground">
              <User className="size-4" />
            </div>
            <input
              id="google-signup-name"
              type="text"
              placeholder="Enter full name"
              autoComplete="name"
              disabled={completeMutation.isPending}
              {...register("name")}
              className={getInputClasses(Boolean(errors.name))}
            />
          </div>
          {errors.name && (
            <p className="text-xs text-destructive flex items-center gap-1 font-medium mt-1">
              <AlertCircle className="size-3.5 shrink-0" />
              <span>{errors.name.message}</span>
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="google-signup-email">Email Address</Label>
            <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
              Google Verified
            </span>
          </div>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground">
              <Mail className="size-4" />
            </div>
            <input
              id="google-signup-email"
              type="email"
              value={pending.profile.email}
              readOnly
              disabled
              className="w-full h-11.5 pl-10 pr-3.5 rounded-xl border border-border/60 bg-muted/40 text-sm text-muted-foreground cursor-not-allowed outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="google-signup-mobile">Mobile Number</Label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground">
                <Phone className="size-4" />
              </div>
              <input
                id="google-signup-mobile"
                type="tel"
                placeholder="Enter mobile number"
                autoComplete="tel"
                disabled={completeMutation.isPending}
                {...register("mobile")}
                className={getInputClasses(Boolean(errors.mobile))}
              />
            </div>
            {errors.mobile && (
              <p className="text-xs text-destructive flex items-center gap-1 font-medium mt-1">
                <AlertCircle className="size-3.5 shrink-0" />
                <span>{errors.mobile.message}</span>
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="google-signup-dob">Date of Birth</Label>
            <Controller
              control={control}
              name="dob"
              render={({ field }) => (
                <DatePicker
                  id="google-signup-dob"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="Enter DOB"
                  minAgeYears={13}
                  disabled={completeMutation.isPending}
                  hasError={Boolean(errors.dob)}
                  placeholderClassName="text-muted-foreground/50"
                  className={`h-11.5 px-3.5 gap-2.5 rounded-xl text-sm transition-all ${
                    errors.dob
                      ? "border-destructive focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-destructive/60"
                      : "border-border/80 hover:border-zinc-400 dark:hover:border-zinc-600 focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-primary/70"
                  }`}
                />
              )}
            />
            {errors.dob && (
              <p className="text-xs text-destructive flex items-center gap-1 font-medium mt-1">
                <AlertCircle className="size-3.5 shrink-0" />
                <span>{errors.dob.message}</span>
              </p>
            )}
          </div>
        </div>

        <motion.button
          type="submit"
          disabled={completeMutation.isPending}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          className="w-full h-12 mt-2 rounded-xl bg-primary text-primary-foreground font-semibold text-sm shadow-lg shadow-primary/25 hover:bg-primary/90 hover:shadow-primary/35 transition-all flex items-center justify-center gap-2 outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          {completeMutation.isPending ? (
            <>
              <Loader2 className="size-4.5 animate-spin" />
              <span>Creating your account...</span>
            </>
          ) : (
            <>
              <Sparkles className="size-4" />
              <span>Complete Sign Up</span>
              <ArrowRight className="size-4" />
            </>
          )}
        </motion.button>
      </form>
    </motion.div>
  );
}
