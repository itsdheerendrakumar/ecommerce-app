import type { Metadata } from "next";

export const instant = false;

export const metadata: Metadata = {
  title: {
    default: "Account",
    template: "%s | Ecommerce",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
