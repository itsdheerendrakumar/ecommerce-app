"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Heart, ShoppingCart, User as UserIcon, LayoutDashboard, Truck } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { getInitials, cn } from "@/lib/utils";

export function PublicNavbar() {
  const pathname = usePathname();
  // Read state directly from Zustand
  const { cart, wishlist, user } = useAppStore();
  const role = user?.role;

  const cartCount = cart ? cart.reduce((acc, item) => acc + item.quantity, 0) : 0;
  const wishlistCount = wishlist ? wishlist.length : 0;
  const initials = getInitials(user?.name || user?.email);
  const avatarUrl = user?.profile_picture || user?.image || user?.avatar;

  const isShopActive = pathname === "/shop" || pathname.startsWith("/shop/") || pathname.startsWith("/product/");
  const isWishlistActive = pathname === "/customer/wishlist";
  const isCartActive = pathname === "/cart";
  const isAdminActive = pathname.startsWith("/admin");
  const isDeliveryActive = pathname.startsWith("/delivery");
  const isCustomerActive = pathname.startsWith("/customer") && !isWishlistActive;

  return (
    <header className="sticky top-0 z-50 w-full border-b border-surface-outline bg-surface-base/95 backdrop-blur-md">
      <div className="container mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-bold text-lg shadow-xs">
            E
          </div>
          <span className="font-bold text-xl tracking-[-0.02em] text-primary">
            Ecommerce<span className="text-secondary-hover">.</span>
          </span>
        </Link>

        {/* Navigation Links */}
        <nav className="flex items-center gap-1 sm:gap-2">
          <Link href="/shop">
            <Button
              variant={isShopActive ? "default" : "ghost"}
              className={cn(
                "rounded-full text-sm font-semibold transition-all",
                isShopActive
                  ? "bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Shop Catalog
            </Button>
          </Link>

          {/* Wishlist Link */}
          <Link href={user ? "/customer/wishlist" : "/login"}>
            <Button
              variant={isWishlistActive ? "default" : "ghost"}
              size="sm"
              className={cn(
                "relative rounded-full px-2.5 sm:px-3 transition-all",
                isWishlistActive
                  ? "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Heart className="w-4 h-4 sm:mr-1.5" />
              <span className="hidden sm:inline text-xs font-semibold">Wishlist</span>
              {wishlistCount > 0 && (
                <span
                  className={cn(
                    "ml-1 sm:ml-1.5 rounded-full text-[10px] font-bold h-4 min-w-4 px-1 flex items-center justify-center transition-colors",
                    isWishlistActive
                      ? "bg-surface-base text-wishlist"
                      : "bg-wishlist text-white"
                  )}
                >
                  {wishlistCount}
                </span>
              )}
            </Button>
          </Link>

          {/* Cart Link */}
          <Link href="/cart">
            <Button
              variant={isCartActive ? "default" : "ghost"}
              size="sm"
              className={cn(
                "relative rounded-full px-2.5 sm:px-3 transition-all",
                isCartActive
                  ? "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <ShoppingCart className="w-4 h-4 sm:mr-1.5" />
              <span className="hidden sm:inline text-xs font-semibold">Cart</span>
              {cartCount > 0 && (
                <span
                  className={cn(
                    "ml-1 sm:ml-1.5 rounded-full text-[10px] font-bold h-4 min-w-4 px-1 flex items-center justify-center transition-colors",
                    isCartActive
                      ? "bg-white text-primary"
                      : "bg-primary text-primary-foreground"
                  )}
                >
                  {cartCount}
                </span>
              )}
            </Button>
          </Link>

          {/* Account Button with Initials Avatar */}
          {user ? (
            <div className="flex items-center gap-2 pl-1 sm:pl-2">
              {role === "admin" ? (
                <Link href="/admin">
                  <Button
                    size="sm"
                    className={cn(
                      "rounded-full px-3.5 text-xs font-semibold transition-all",
                      isAdminActive
                        ? "bg-primary text-primary-foreground shadow-sm ring-2 ring-primary/30 hover:bg-primary-hover"
                        : "bg-dispatch text-white hover:bg-primary"
                    )}
                  >
                    <LayoutDashboard className="w-3.5 h-3.5 sm:mr-1.5" />
                    <span className="hidden sm:inline">Admin</span>
                  </Button>
                </Link>
              ) : role === "delivery-partner" ? (
                <Link href="/delivery">
                  <Button
                    size="sm"
                    className={cn(
                      "rounded-full px-3.5 text-xs font-semibold transition-all",
                      isDeliveryActive
                        ? "bg-primary text-primary-foreground shadow-sm ring-2 ring-primary/30 hover:bg-primary-hover"
                        : "bg-success text-success-foreground hover:bg-success/90"
                    )}
                  >
                    <Truck className="w-3.5 h-3.5 sm:mr-1.5" />
                    <span className="hidden sm:inline">Courier Hub</span>
                  </Button>
                </Link>
              ) : (
                <Link href="/customer/profile">
                  <Button
                    size="sm"
                    className={cn(
                      "rounded-full px-3.5 text-xs font-semibold transition-all",
                      isCustomerActive
                        ? "bg-primary text-primary-foreground shadow-sm ring-2 ring-primary/30 hover:bg-primary-hover"
                        : "bg-muted text-foreground hover:bg-muted/80"
                    )}
                  >
                    <UserIcon className="w-3.5 h-3.5 sm:mr-1.5" />
                    <span className="hidden sm:inline">{user.name ? user.name.split(" ")[0] : "Account"}</span>
                  </Button>
                </Link>
              )}

              {/* Avatar circle with initials or profile picture */}
              <Link
                href={role === "admin" ? "/admin" : role === "delivery-partner" ? "/delivery" : "/customer/profile"}
                title={user.name || user.email}
              >
                <div
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full font-bold text-[11px] ring-2 hover:scale-105 transition-transform overflow-hidden",
                    (role === "admin" ? isAdminActive : role === "delivery-partner" ? isDeliveryActive : isCustomerActive)
                      ? "bg-primary text-primary-foreground ring-primary shadow-xs"
                      : "bg-treatment-panel text-primary ring-primary/20"
                  )}
                >
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={user.name || "User"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span>{initials}</span>
                  )}
                </div>
              </Link>
            </div>
          ) : (
            <Link href="/login">
              <Button size="sm" className="rounded-full px-4 text-xs font-bold">
                Sign In
              </Button>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
