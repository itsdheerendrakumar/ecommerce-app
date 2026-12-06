import type { Metadata } from "next";
import { Mulish } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import TanstackProvider from "@/components/providers/Tanstack";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { Toaster } from "@/components/ui/sonner";
import { AppShell } from "@/components/layout/AppShell";
import { Suspense } from "react";

const mulish = Mulish({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
  variable: "--font-mulish",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Ecommerce",
  description: "",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn("h-full", "antialiased", "font-sans", mulish.variable)}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <Toaster position="top-right" richColors theme="system" />
        <TanstackProvider>
          <AuthProvider>
            <Suspense fallback={null}>
              <AppShell>{children}</AppShell>
            </Suspense>
          </AuthProvider>
        </TanstackProvider>
      </body>
    </html>
  );
}
