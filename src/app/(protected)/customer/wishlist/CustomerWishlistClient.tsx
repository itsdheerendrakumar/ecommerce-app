"use client";

import { useAppStore } from "@/store/useAppStore";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { Trash2, ShoppingCart, Heart, Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getProductsApi } from "@/lib/client-api/product";
import { queryKeys } from "@/constants/query-key";

export default function CustomerWishlistClient() {
  const { wishlist, toggleWishlist, addToCart } = useAppStore();
  const router = useRouter();

  const { data, isLoading } = useQuery({
    queryKey: [queryKeys.products],
    queryFn: () => getProductsApi(),
  });

  const products = data?.data?.data || [];
  const wishlistProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 sm:space-y-8 pb-16 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-surface-outline pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-primary">Saved Wishlist</h1>
          <p className="text-xs sm:text-sm text-medium mt-1">Keep track of items you wish to purchase later.</p>
        </div>
        <span className="text-xs sm:text-sm font-semibold bg-treatment-panel text-primary px-3 py-1 rounded-full shrink-0">
          {wishlistProducts.length} saved
        </span>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : wishlistProducts.length === 0 ? (
        <div className="text-center py-16 sm:py-20 px-4 sm:px-8 bg-card rounded-3xl border border-dashed space-y-4">
          <div className="flex h-16 w-16 mx-auto items-center justify-center rounded-2xl bg-wishlist-soft text-wishlist">
            <Heart className="w-8 h-8" />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold">Your wishlist is empty</h2>
          <p className="text-muted-foreground text-xs sm:text-sm max-w-sm mx-auto">
            Explore our curated collections and click the heart icon on any product to save it here.
          </p>
          <div className="pt-2">
            <Button className="rounded-full px-8" onClick={() => router.push("/shop")}>
              Explore Collection
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
          {wishlistProducts.map((product, index) => {
            const primaryImg = product.images?.[0] || "";
            return (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.05 }}
                className="border rounded-2xl overflow-hidden bg-card shadow-xs hover:shadow-md transition-shadow flex flex-col"
              >
                <div className="aspect-square bg-muted relative">
                  <img
                    src={primaryImg}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product.id)}
                    className="absolute top-3 right-3 bg-surface-base/90 backdrop-blur-md p-2 rounded-full hover:bg-wishlist hover:text-white transition-colors text-wishlist shadow-xs"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-5 flex flex-col flex-1">
                  <span className="text-[11px] font-semibold text-primary-hover uppercase tracking-wider mb-1">
                    {product.category}
                  </span>
                  <h3 className="font-bold text-base line-clamp-1 mb-2 text-high">{product.name}</h3>
                  <p className="font-bold text-xl text-primary mb-4">
                    ₹{product.price.toLocaleString("en-IN")}
                  </p>
                  <Button
                    className="w-full mt-auto rounded-full font-semibold"
                    onClick={() => {
                      addToCart(product);
                      toggleWishlist(product.id);
                    }}
                  >
                    <ShoppingCart className="w-4 h-4 mr-2" /> Move to Cart
                  </Button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
