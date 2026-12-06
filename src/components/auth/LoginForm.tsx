"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  AlertCircle,
  ShieldCheck,
  User,
  Truck,
} from "lucide-react";
import { loginSchema, type LoginFormData } from "@/lib/validations/auth";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/query-key";
import { getProfile, login } from "@/lib/client-api/auth";
import type {
  LoginPayload,
  MfaChallengeData,
  PendingGoogleSignup,
} from "@/lib/client-api/auth/types";
import { useAuthSuccess } from "@/hooks/useAuthSuccess";
import { getApiErrorMessage } from "./auth-form-utils";
import { GoogleAuthButton } from "./GoogleAuthButton";
import { GoogleCompleteProfileForm } from "./GoogleCompleteProfileForm";
import { MfaVerifyForm } from "./MfaVerifyForm";
import { toast } from "sonner";

const ROLE_CREDENTIALS = [
  {
    role: "Admin",
    email: "testadmin1@yopmail.com",
    password: "Testadmin1@yopmail.com",
    icon: ShieldCheck,
  },
  {
    role: "Customer",
    email: "testcustomer1@yopmail.com",
    password: "Testcustomer1@yopmail.com",
    icon: User,
  },
  {
    role: "Delivery Partner",
    email: "testdeliverpartner@yopmail.com",
    password: "L!qG%OX9Wb",
    icon: Truck,
  },
] as const;

export function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [pendingGoogleSignup, setPendingGoogleSignup] = useState<PendingGoogleSignup | null>(null);
  const [pendingMfa, setPendingMfa] = useState<MfaChallengeData | null>(null);
  const [isGooglePending, setIsGooglePending] = useState(false);
  const queryClient = useQueryClient();
  const handleAuthSuccess = useAuthSuccess();
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: false,
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (payload: LoginPayload) => {
      const loginResult = await login(payload);
      if (loginResult.status === "mfa_required") {
        return {
          status: "mfa_required" as const,
          challenge: loginResult,
        };
      }

      const profile = await queryClient.fetchQuery({
        queryKey: [queryKeys.me],
        queryFn: getProfile,
        staleTime: 0,
      });
      const loggedInUser = profile.user ?? profile.data?.data ?? null;
      if (!loggedInUser) {
        throw new Error("Unable to fetch user profile");
      }
      return {
        status: "authenticated" as const,
        user: loggedInUser,
      };
    },
    onSuccess: (result) => {
      if (result.status === "mfa_required") {
        setPendingMfa(result.challenge);
        toast.success("Verification code sent to your email.");
        return;
      }
      handleAuthSuccess(result.user, "Signed in successfully!");
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, "Invalid credentials"));
    },
  });

  const rememberMe = watch("rememberMe");
  const currentEmail = watch("email");

  const handleSelectRole = (email: string, password: string) => {
    setValue("email", email, { shouldValidate: true, shouldDirty: true });
    setValue("password", password, { shouldValidate: true, shouldDirty: true });
  };

  const onSubmit = async (data: LoginFormData) => {
    loginMutation.mutate(data)
  };

  const getInputClasses = (hasError?: boolean, isPassword?: boolean) =>
    `w-full h-11.5 pl-10 ${isPassword ? "pr-11" : "pr-3.5"} rounded-xl border bg-surface-base text-sm text-high transition-all placeholder:text-low outline-none disabled:opacity-50 ${hasError
      ? "border-destructive focus:border-transparent focus:ring-2 focus:ring-destructive/60"
      : "border-border hover:border-primary/40 focus:border-primary focus:ring-2 focus:ring-secondary/40"
    }`;

  if (pendingGoogleSignup) {
    return (
      <GoogleCompleteProfileForm
        pending={pendingGoogleSignup}
        onCancel={() => setPendingGoogleSignup(null)}
      />
    );
  }

  if (pendingMfa) {
    return (
      <MfaVerifyForm
        challenge={pendingMfa}
        onBack={() => setPendingMfa(null)}
        onVerified={(loggedInUser) =>
          handleAuthSuccess(loggedInUser, "Signed in successfully!")
        }
      />
    );
  }

  return (
    <div className="w-full space-y-5">
      <div className="space-y-1.5 text-left">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-primary">
          Welcome back
        </h1>
        <p className="text-sm text-medium">
          Enter your credentials to access your Ecommerce account
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-surface-dim p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-foreground">
            Demo Credentials
          </span>
          <span className="text-[11px] text-muted-foreground">
            Select a role to autofill
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {ROLE_CREDENTIALS.map((cred) => {
            const Icon = cred.icon;
            const isSelected = currentEmail === cred.email;

            return (
              <button
                key={cred.role}
                type="button"
                disabled={loginMutation.isPending}
                onClick={() => handleSelectRole(cred.email, cred.password)}
                className={`flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg border text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 ${
                  isSelected
                    ? "border-primary bg-primary text-primary-foreground shadow-xs"
                    : "border-border bg-background hover:bg-muted text-foreground"
                }`}
              >
                <Icon className="size-3.5 shrink-0" />
                <span className="truncate">{cred.role}</span>
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="login-email">Email Address</Label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground">
              <Mail className="size-4" />
            </div>
            <input
              id="login-email"
              type="email"
              placeholder="Enter email"
              autoComplete="email"
              disabled={loginMutation.isPending}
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

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <Label htmlFor="login-password">Password</Label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-primary hover:underline transition-colors"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground">
              <Lock className="size-4" />
            </div>
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter password"
              autoComplete="current-password"
              disabled={loginMutation.isPending}
              {...register("password")}
              className={getInputClasses(Boolean(errors.password), true)}
            />
            <button
              type="button"
              disabled={loginMutation.isPending}
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-muted-foreground hover:text-foreground transition-colors"
              title={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="size-4.5" />
              ) : (
                <Eye className="size-4.5" />
              )}
            </button>
          </div>
          {errors.password && (
            <motion.p
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-xs text-destructive flex items-center gap-1 font-medium mt-1"
            >
              <AlertCircle className="size-3.5" />
              {errors.password.message}
            </motion.p>
          )}
        </div>

        <div className="flex items-center space-x-2.5 pt-1">
          <Checkbox
            id="remember-me"
            checked={rememberMe}
            onCheckedChange={(checked) => setValue("rememberMe", Boolean(checked))}
            disabled={loginMutation.isPending}
          />
          <label
            htmlFor="remember-me"
            className="text-xs text-muted-foreground select-none cursor-pointer font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
          >
            Keep me signed in for 30 days
          </label>
        </div>

        <motion.button
          type="submit"
          disabled={loginMutation.isPending}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          className="w-full h-12 mt-2 rounded-full bg-primary text-primary-foreground font-semibold text-sm shadow-sm hover:bg-primary-hover active:bg-primary-pressed transition-all flex items-center justify-center gap-2 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          {loginMutation.isPending ? (
            <>
              <Loader2 className="size-4.5 animate-spin" />
              <span>Signing in...</span>
            </>
          ) : (
            <>
              <span>Sign In to Account</span>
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
            mode="login"
            rememberMe={rememberMe}
            disabled={loginMutation.isPending || isGooglePending}
            onNeedsProfile={setPendingGoogleSignup}
            onPendingChange={setIsGooglePending}
          />
        </div>

        <p className="text-center text-xs text-muted-foreground pt-3">
          Don&apos;t have an account?{" "}
          <Link
            href="/signup"
            className="font-semibold text-primary hover:underline underline-offset-4"
          >
            Create an account
          </Link>
        </p>
      </form>
    </div>
  );
}
