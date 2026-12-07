import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Loader2 } from "lucide-react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { verifyResetToken } from "@/services/forgot-password";

export const metadata: Metadata = {
  title: "Reset Password",
  description: "Set a new password for your Ecommerce account.",
  robots: {
    index: false,
    follow: false,
  },
};

async function ResetPasswordContent({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  await connection();
  const params = await searchParams;
  const rawToken = typeof params.token === "string" ? params.token : "";
  const isTokenValid = rawToken ? await verifyResetToken(rawToken) : false;

  return <ResetPasswordForm key={rawToken} token={rawToken} isTokenValid={isTokenValid} />;
}

export default function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  return (
    <AuthLayout>
      <Suspense
        fallback={
          <div className="flex items-center justify-center py-12 text-muted-foreground gap-2 text-sm">
            <Loader2 className="size-4 animate-spin" />
            <span>Verifying reset link...</span>
          </div>
        }
      >
        <ResetPasswordContent searchParams={searchParams} />
      </Suspense>
    </AuthLayout>
  );
}
