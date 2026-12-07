"use client";

import Link from "next/link";

const FOOTER_CATEGORIES = [
  "Electronics",
  "Wearables",
  "Furniture",
  "Fashion",
  "Accessories",
  "Home Decor",
];

export function StoreFooter() {
  return (
    <footer className="border-t border-surface-outline bg-surface-dim text-high mt-auto">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center gap-2 group">
              <div className="w-7 h-7 rounded-lg bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm shadow-xs">
                E
              </div>
              <span className="font-bold text-base tracking-[-0.02em] text-primary">
                Ecommerce<span className="text-secondary-hover">.</span>
              </span>
            </Link>
            <p className="text-xs text-medium leading-relaxed max-w-xs">
              Curated flagship electronics, timeless wearables, ergonomic furniture, and modern lifestyle essentials with swift doorstep delivery.
            </p>
          </div>

          <nav aria-label="Store Navigation" className="space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-primary">
              Storefront
            </h2>
            <ul className="space-y-2 text-xs text-medium">
              <li>
                <Link href="/" className="hover:text-primary transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/shop" className="hover:text-primary transition-colors">
                  Shop Catalog
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-primary transition-colors">
                  Shopping Cart
                </Link>
              </li>
            </ul>
          </nav>

          <nav aria-label="Product Categories" className="space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-primary">
              Categories
            </h2>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-medium">
              {FOOTER_CATEGORIES.map((category) => (
                <li key={category}>
                  <Link
                    href={`/shop?category=${encodeURIComponent(category)}`}
                    className="hover:text-primary transition-colors"
                  >
                    {category}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Account Navigation" className="space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-primary">
              Account
            </h2>
            <ul className="space-y-2 text-xs text-medium">
              <li>
                <Link href="/login" className="hover:text-primary transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/signup" className="hover:text-primary transition-colors">
                  Create Account
                </Link>
              </li>
              <li>
                <Link
                  href="/customer/orders"
                  className="hover:text-primary transition-colors"
                >
                  Track Orders
                </Link>
              </li>
            </ul>
          </nav>
        </div>

        <div className="mt-8 pt-6 border-t border-surface-outline flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-low">
          <p>&copy; 2026 Ecommerce. All rights reserved.</p>
          <p>Official Warranty &bull; Secure Stripe Checkout &bull; Fast Fulfillment</p>
        </div>
      </div>
    </footer>
  );
}
