"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion, AnimatePresence } from "framer-motion";
import {
  User,
  Mail,
  Lock,
  Phone,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import { signupSchema, type SignupFormData } from "@/lib/validations/auth";
import { PasswordStrengthMeter } from "./PasswordStrengthMeter";
import { DatePicker } from "@/components/common/DatePicker";
import { Label } from "@/components/ui/label";
import { useMutation } from "@tanstack/react-query";
import { signup } from "@/lib/client-api/auth";
import type { PendingGoogleSignup, SignupPayload } from "@/lib/client-api/auth/types";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/store/useAppStore";
import { GoogleAuthButton } from "./GoogleAuthButton";
import { GoogleCompleteProfileForm } from "./GoogleCompleteProfileForm";

export function SignupForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [pendingGoogleSignup, setPendingGoogleSignup] = useState<PendingGoogleSignup | null>(null);
  const [isGooglePending, setIsGooglePending] = useState(false);
  const router = useRouter();
  const {user} = useAppStore();

  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: "",
      email: "",
      mobile: "",
      dob: "",
      password: "",
      confirmPassword: "",
    },
  });

  const signupMutation = useMutation({
    mutationFn: (payload: SignupPayload) => signup(payload),
    onSuccess: () => {
      // reset()
    },
    onError: () => {

    }
  })

  const passwordValue = watch("password") || "";

  useEffect(() => {
    if(user) router.push("/")
  }, [user, router]);

  if (pendingGoogleSignup) {
    return (
      <GoogleCompleteProfileForm
        pending={pendingGoogleSignup}
        onCancel={() => setPendingGoogleSignup(null)}
      />
    );
  }

  const onSubmit = async (data: SignupFormData) => {
    signupMutation.mutate(data)
  };

  const getInputClasses = (hasError?: boolean, isPassword?: boolean) =>
    `w-full h-11.5 pl-10 ${isPassword ? "pr-11" : "pr-3.5"} rounded-xl border bg-background text-sm text-foreground transition-all placeholder:text-muted-foreground/50 outline-none disabled:opacity-50 ${hasError
      ? "border-destructive focus:border-transparent focus:ring-2 focus:ring-destructive/60"
      : "border-border/80 hover:border-zinc-400 dark:hover:border-zinc-600 focus:border-transparent focus:ring-2 focus:ring-primary/70"
    }`;

  return (
    <div className="w-full space-y-5">
      <div className="space-y-1.5 text-left">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
          Create an account
        </h1>
        <p className="text-sm text-muted-foreground">
          Enter your personal details to get started with StoreFront
        </p>
      </div>


      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="signup-name">Full Name</Label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground">
              <User className="size-4" />
            </div>
            <input
              id="signup-name"
              type="text"
              placeholder="Enter name"
              autoComplete="name"
              disabled={signupMutation.isPending}
              {...register("name")}
              className={getInputClasses(Boolean(errors.name))}
            />
          </div>
          {errors.name && (
            <motion.p
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-xs text-destructive flex items-center gap-1 font-medium mt-1"
            >
              <AlertCircle className="size-3.5" />
              {errors.name.message}
            </motion.p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="signup-email">Email Address</Label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground">
              <Mail className="size-4" />
            </div>
            <input
              id="signup-email"
              type="email"
              placeholder="Enter email"
              autoComplete="email"
              disabled={signupMutation.isPending}
              {...register("email")}
              className={getInputClasses(Boolean(errors.email))}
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="signup-mobile">Mobile Number</Label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground">
                <Phone className="size-4" />
              </div>
              <input
                id="signup-mobile"
                type="tel"
                placeholder="Enter mobile number"
                autoComplete="tel"
                disabled={signupMutation.isPending}
                {...register("mobile")}
                className={getInputClasses(Boolean(errors.mobile))}
              />
            </div>
            {errors.mobile && (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-xs text-destructive flex items-center gap-1 font-medium mt-1"
              >
                <AlertCircle className="size-3.5 shrink-0" />
                <span>{errors.mobile.message}</span>
              </motion.p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="signup-dob">Date of Birth</Label>
            <Controller
              control={control}
              name="dob"
              render={({ field }) => (
                <DatePicker
                  id="signup-dob"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="Enter DOB"
                  minAgeYears={13}
                  disabled={signupMutation.isPending}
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
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-xs text-destructive flex items-center gap-1 font-medium mt-1"
              >
                <AlertCircle className="size-3.5 shrink-0" />
                <span>{errors.dob.message}</span>
              </motion.p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="signup-password">Password</Label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground">
              <Lock className="size-4" />
            </div>
            <input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter password"
              autoComplete="new-password"
              disabled={signupMutation.isPending}
              {...register("password")}
              className={getInputClasses(Boolean(errors.password), true)}
            />
            <button
              type="button"
              disabled={signupMutation.isPending}
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-muted-foreground hover:text-foreground transition-colors"
              title={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
            </button>
          </div>

          <PasswordStrengthMeter password={passwordValue} />

          {errors.password && (
            <motion.p
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-xs text-destructive flex items-center gap-1 font-medium mt-1"
            >
              <AlertCircle className="size-3.5 shrink-0" />
              <span>{errors.password.message}</span>
            </motion.p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="signup-confirm-password">Confirm Password</Label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground">
              <Lock className="size-4" />
            </div>
            <input
              id="signup-confirm-password"
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Confirm password"
              autoComplete="new-password"
              disabled={signupMutation.isPending}
              {...register("confirmPassword")}
              className={getInputClasses(Boolean(errors.confirmPassword), true)}
            />
            <button
              type="button"
              disabled={signupMutation.isPending}
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-muted-foreground hover:text-foreground transition-colors"
              title={showConfirmPassword ? "Hide password" : "Show password"}
            >
              {showConfirmPassword ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
            </button>
          </div>
          {errors.confirmPassword && (
            <motion.p
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-xs text-destructive flex items-center gap-1 font-medium mt-1"
            >
              <AlertCircle className="size-3.5" />
              {errors.confirmPassword.message}
            </motion.p>
          )}
        </div>

        <motion.button
          type="submit"
          disabled={signupMutation.isPending}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          className="w-full h-12 mt-2 rounded-xl bg-primary text-primary-foreground font-semibold text-sm shadow-lg shadow-primary/25 hover:bg-primary/90 hover:shadow-primary/35 transition-all flex items-center justify-center gap-2 outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          {signupMutation.isPending ? (
            <>
              <Loader2 className="size-4.5 animate-spin" />
              <span>Creating your account...</span>
            </>
          ) : (
            <>
              <Sparkles className="size-4" />
              <span>Create Account</span>
              <ArrowRight className="size-4" />
            </>
          )}
        </motion.button>

        <div className="space-y-3 pt-1">
          <div className="relative flex items-center justify-center my-1">
            <div className="w-full border-t border-border/80" />
            <span className="absolute bg-background px-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              or
            </span>
          </div>

          <GoogleAuthButton
            mode="signup"
            rememberMe={true}
            disabled={signupMutation.isPending || isGooglePending}
            onNeedsProfile={setPendingGoogleSignup}
            onPendingChange={setIsGooglePending}
          />
        </div>

        <p className="text-center text-xs text-muted-foreground pt-3">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-primary hover:underline underline-offset-4"
          >
            Sign in
          </Link>
        </p>
      </form>
    </div>
  );
}
