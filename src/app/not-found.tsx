import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ShoppingBag } from "lucide-react";

export const metadata: Metadata = {
  title: "Page Not Found",
  description:
    "The page or product you requested could not be found on Ecommerce.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center bg-surface-base text-high">
      <div className="max-w-md space-y-5">
        <span className="inline-block text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-treatment-panel text-primary">
          404 &bull; Not Found
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.02em] text-primary">
          We couldn&apos;t find that page
        </h1>
        <p className="text-sm text-medium leading-relaxed">
          The page or product you are looking for may have moved, been unpublished, or no longer exists.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link href="/" className="w-full sm:w-auto">
            <Button variant="outline" className="w-full rounded-full px-6">
              <ArrowLeft className="w-4 h-4 mr-2" /> Return Home
            </Button>
          </Link>
          <Link href="/shop" className="w-full sm:w-auto">
            <Button className="w-full rounded-full px-6">
              <ShoppingBag className="w-4 h-4 mr-2" /> Browse Catalog
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
