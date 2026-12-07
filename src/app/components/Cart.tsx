"use client";

import { useAppStore } from "@/store/useAppStore";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { ShoppingBag, Trash2, ArrowRight } from "lucide-react";
import { StoreImage } from "@/components/common/StoreImage";

export default function Cart() {
  const { cart, removeFromCart, updateCartQuantity } = useAppStore();
  const router = useRouter();

  const total = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  return (
    <div className="flex flex-col bg-surface-base text-high w-full min-w-0">
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 space-y-6 sm:space-y-8 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-surface-outline pb-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-primary">Shopping Cart</h1>
            <p className="text-xs sm:text-sm text-medium mt-1">Review your selected items and proceed to checkout.</p>
          </div>
          <span className="text-xs sm:text-sm font-semibold bg-treatment-panel text-primary px-3 py-1 rounded-full shrink-0">
            {cart.length} {cart.length === 1 ? "item" : "items"}
          </span>
        </div>

        {cart.length === 0 ? (
          <Card className="text-center p-6 sm:p-14 border-dashed rounded-3xl">
            <div className="flex h-16 w-16 mx-auto items-center justify-center rounded-2xl bg-muted text-muted-foreground mb-4">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <CardHeader>
              <CardTitle className="text-xl sm:text-2xl font-bold">Your cart is currently empty</CardTitle>
              <p className="text-xs sm:text-sm text-muted-foreground max-w-sm mx-auto mt-2">
                Looks like you haven&apos;t added anything to your cart yet. Explore our collection of premium items.
              </p>
            </CardHeader>
            <CardFooter className="justify-center pt-4">
              <Button size="lg" className="rounded-full px-8" onClick={() => router.push("/shop")}>
                Start Shopping
              </Button>
            </CardFooter>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
            <div className="lg:col-span-2 space-y-4 min-w-0">
              {cart.map((item, index) => (
                <motion.div
                  key={item.product.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card className="rounded-2xl overflow-hidden border">
                    <CardContent className="flex flex-col sm:flex-row items-stretch sm:items-center p-4 sm:p-5 gap-4 sm:gap-5">
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-xl border shrink-0 bg-muted overflow-hidden">
                          <StoreImage
                            src={item.product.images?.[0]}
                            alt={item.product.name}
                            fill
                            sizes="96px"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0 space-y-1 text-left">
                          <span className="text-[10px] font-bold text-primary uppercase tracking-wider">
                            {item.product.category}
                          </span>
                          <h3 className="font-bold text-sm sm:text-base truncate">{item.product.name}</h3>
                          <p className="text-xs text-muted-foreground">₹{item.product.price.toLocaleString("en-IN")} each</p>

                          <div className="flex items-center justify-start gap-2 pt-1.5">
                            <button
                              type="button"
                              aria-label={`Decrease quantity of ${item.product.name}`}
                              className="w-7 h-7 rounded-md border flex items-center justify-center text-sm font-bold hover:bg-muted"
                              onClick={() => updateCartQuantity(item.product.id, item.quantity - 1)}
                            >
                              -
                            </button>
                            <span className="w-8 text-center text-xs font-semibold">{item.quantity}</span>
                            <button
                              type="button"
                              aria-label={`Increase quantity of ${item.product.name}`}
                              className="w-7 h-7 rounded-md border flex items-center justify-center text-sm font-bold hover:bg-muted"
                              onClick={() => updateCartQuantity(item.product.id, item.quantity + 1)}
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between border-t sm:border-t-0 pt-3 sm:pt-0 sm:self-stretch gap-2">
                        <p className="font-bold text-base sm:text-lg text-primary">
                          ₹{(item.product.price * item.quantity).toLocaleString("en-IN")}
                        </p>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:bg-destructive/10 text-xs h-8"
                          onClick={() => removeFromCart(item.product.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5 mr-1" /> Remove
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>

            <div className="min-w-0">
              <Card className="lg:sticky lg:top-20 rounded-2xl border shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg">Order Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3.5 text-sm">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal</span>
                    <span className="font-semibold text-foreground">₹{total.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-medium">
                    <span>Estimated Shipping</span>
                    <span className="font-semibold text-savings">Free</span>
                  </div>
                  <div className="border-t border-surface-outline pt-3.5 flex justify-between font-bold text-xl">
                    <span>Total</span>
                    <span className="text-primary">₹{total.toLocaleString("en-IN")}</span>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button
                    className="w-full h-12 rounded-full font-semibold shadow-sm text-base"
                    onClick={() => router.push("/customer/checkout")}
                  >
                    Proceed to Checkout <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
