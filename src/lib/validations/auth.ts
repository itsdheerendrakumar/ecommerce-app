import { z } from "zod";

/**
 * Authentication Validation Schemas
 * Exported separately from UI components for maintainability and modularity.
 */

// Password strength evaluation utility
export interface PasswordStrengthResult {
  score: number; // 0 to 4
  label: "Too Weak" | "Weak" | "Medium" | "Strong" | "Very Strong";
  color: string;
  checks: {
    length: boolean;
    hasUppercase: boolean;
    hasLowercase: boolean;
    hasNumber: boolean;
    hasSpecial: boolean;
  };
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const checks = {
    length: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
  };

  let score = 0;
  if (checks.length) score += 1;
  if (checks.hasUppercase && checks.hasLowercase) score += 1;
  if (checks.hasNumber) score += 1;
  if (checks.hasSpecial) score += 1;

  if (password.length === 0) {
    return {
      score: 0,
      label: "Too Weak",
      color: "bg-muted",
      checks,
    };
  }

  const levels: Record<number, { label: PasswordStrengthResult["label"]; color: string }> = {
    1: { label: "Weak", color: "bg-destructive" },
    2: { label: "Medium", color: "bg-warning" },
    3: { label: "Strong", color: "bg-success" },
    4: { label: "Very Strong", color: "bg-primary" },
  };

  return {
    score,
    label: levels[score]?.label || "Weak",
    color: levels[score]?.color || "bg-destructive",
    checks,
  };
}

export const strongPasswordSchema = z
  .string()
  .min(1, "Password is required")
  .min(8, "Password must be at least 8 characters")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter")
  .regex(/[0-9]/, "Password must contain at least one number")
  .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character");

// Login validation schema
export const loginSchema = z.object({
  email: z
    .string()
    .min(1, "Email address is required")
    .email("Please enter a valid email address"),
  password: z
    .string()
    .min(1, "Password is required")
    .min(6, "Password must be at least 6 characters"),
  rememberMe: z.boolean().default(false).optional(),
});

export type LoginFormData = z.infer<typeof loginSchema>;

// Helper for date of birth validation (min 13 years old, valid past date)
const validateAge = (dateString: string): boolean => {
  if (!dateString) return false;
  const birthDate = new Date(dateString);
  if (isNaN(birthDate.getTime())) return false;
  
  const today = new Date();
  // Must be in the past
  if (birthDate >= today) return false;

  // Calculate age
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }

  return age >= 13 && age <= 120;
};

// Signup validation schema
export const signupSchema = z
  .object({
    name: z
      .string()
      .min(1, "Full name is required")
      .min(2, "Name must be at least 2 characters")
      .max(60, "Name must not exceed 60 characters")
      .regex(/^[a-zA-Z\s'-]+$/, "Name can only contain letters, spaces, hyphens, and apostrophes"),
    email: z
      .string()
      .min(1, "Email address is required")
      .email("Please enter a valid email address"),
    mobile: z
      .string()
      .min(1, "Mobile number is required")
      .regex(/^[0-9+\s()-]{10,16}$/, "Please enter a valid phone number")
      .refine(
        (val) => {
          const digits = val.replace(/\D/g, "");
          return digits.length >= 10 && digits.length <= 15;
        },
        { message: "Mobile number must have between 10 and 15 digits" }
      ),
    dob: z
      .string()
      .min(1, "Date of birth is required")
      .refine(validateAge, {
        message: "You must be at least 13 years old with a valid date of birth",
      }),
    password: strongPasswordSchema,
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type SignupFormData = z.infer<typeof signupSchema>;

// Change Password validation schema (Frontend)
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: strongPasswordSchema,
    confirmPassword: z.string().min(1, "Please confirm your new password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "New passwords do not match",
    path: ["confirmPassword"],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "New password must be different from current password",
    path: ["newPassword"],
  });

export type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;

// Change Password API schema (Backend - confirmPassword optional)
export const changePasswordApiSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: strongPasswordSchema,
    confirmPassword: z.string().optional(),
  })
  .refine(
    (data) => !data.confirmPassword || data.newPassword === data.confirmPassword,
    {
      message: "New passwords do not match",
      path: ["confirmPassword"],
    }
  )
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "New password must be different from current password",
    path: ["newPassword"],
  });

export type ChangePasswordApiPayload = z.infer<typeof changePasswordApiSchema>;

export const googleAuthCodeSchema = z.object({
  code: z.string().min(1, "Google authorization code is required"),
  rememberMe: z.boolean().optional(),
});

export const googleCompleteFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Full name is required")
    .min(2, "Name must be at least 2 characters")
    .max(60, "Name must not exceed 60 characters")
    .regex(
      /^[\p{L}\s'.-]+$/u,
      "Name can only contain letters, spaces, periods, hyphens, and apostrophes"
    ),
  mobile: z
    .string()
    .min(1, "Mobile number is required")
    .regex(/^[0-9+\s()-]{10,16}$/, "Please enter a valid phone number")
    .refine(
      (val) => {
        const digits = val.replace(/\D/g, "");
        return digits.length >= 10 && digits.length <= 15;
      },
      { message: "Mobile number must have between 10 and 15 digits" }
    ),
  dob: z
    .string()
    .min(1, "Date of birth is required")
    .refine(validateAge, {
      message: "You must be at least 13 years old with a valid date of birth",
    }),
});

export type GoogleCompleteFormData = z.infer<typeof googleCompleteFormSchema>;

export const googleCompleteSignupSchema = googleCompleteFormSchema.extend({
  idToken: z.string().min(1, "Google identity token is required"),
  rememberMe: z.boolean().optional(),
});

export type GoogleCompleteSignupPayload = z.infer<typeof googleCompleteSignupSchema>;

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email address is required")
    .email("Please enter a valid email address"),
});

export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, "Reset token is missing"),
    newPassword: strongPasswordSchema,
    confirmPassword: z.string().min(1, "Please confirm your new password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;

export const resetPasswordApiSchema = z
  .object({
    token: z.string().min(1, "Reset token is required"),
    newPassword: strongPasswordSchema,
    confirmPassword: z.string().optional(),
  })
  .refine(
    (data) => !data.confirmPassword || data.newPassword === data.confirmPassword,
    {
      message: "Passwords do not match",
      path: ["confirmPassword"],
    }
  );

export type ResetPasswordApiPayload = z.infer<typeof resetPasswordApiSchema>;


