import type { Metadata } from "next";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { SignupForm } from "@/components/auth/SignupForm";

export const metadata: Metadata = {
  title: "Create Account",
  description:
    "Join Ecommerce today. Enjoy exclusive welcome perks, seamless order tracking, express deliveries, and curated luxury collections.",
  robots: {
    index: false,
    follow: true,
  },
};

export default function SignupPage() {
  return (
    <AuthLayout>
      <SignupForm />
    </AuthLayout>
  );
}
