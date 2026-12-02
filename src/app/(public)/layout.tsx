import type { ReactNode } from "react";
import { GoogleOAuthProvider } from "@react-oauth/google";

export default function PublicAuthLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <GoogleOAuthProvider
      clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "unconfigured"}
    >
      {children}
    </GoogleOAuthProvider>
  );
}
