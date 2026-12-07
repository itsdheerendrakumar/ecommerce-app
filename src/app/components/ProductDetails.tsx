"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useAppStore, type Product } from "@/store/useAppStore";
import { Button } from "@/components/ui/button";
import {
  Star,
  Truck,
  Shield,
  ArrowLeft,
  Heart,
  Check,
  ShoppingCart,
  Loader2,
  ChevronRight,
} from "lucide-react";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { getProductByIdApi } from "@/lib/client-api/product";
import { queryKeys } from "@/constants/query-key";
import { StoreImage } from "@/components/common/StoreImage";
import { useIsMounted } from "@/hooks/useIsMounted";

interface ProductDetailsProps {
  initialProduct?: Product;
  relatedProducts?: Product[];
}

export default function ProductDetails({
  initialProduct,
  relatedProducts = [],
}: ProductDetailsProps) {
  const params = useParams();
  const id = (params?.id as string) || initialProduct?.id || "";
  const { addToCart, toggleWishlist, wishlist } = useAppStore();
  const mounted = useIsMounted();

  const { data, isLoading } = useQuery({
    queryKey: [queryKeys.product, id],
    queryFn: () => getProductByIdApi(id),
    enabled: mounted && Boolean(id) && initialProduct?.id !== id,
    staleTime: 60_000,
  });

  const product = data?.data?.data ?? (initialProduct?.id === id ? initialProduct : undefined);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  if (isLoading && !product) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-8 text-center space-y-4 min-h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-muted-foreground text-sm">
          Loading product details...
        </p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-8 text-center space-y-4 min-h-[50vh]">
        <h1 className="text-2xl font-bold">Product Not Found</h1>
        <p className="text-muted-foreground text-sm">
          The product you are looking for does not exist or has been removed.
        </p>
        <Link href="/shop">
          <Button>Back to Shop</Button>
        </Link>
      </div>
    );
  }

  const isWished = mounted && wishlist.includes(product.id);
  const mainImage = selectedImage || product.images?.[0] || "";
  const inStock = product.stock > 0;

  const handleAddToCart = () => {
    if (!inStock) return;
    for (let i = 0; i < qty; i++) {
      addToCart(product);
    }
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div className="flex flex-col bg-surface-base text-high w-full min-w-0">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 space-y-6 sm:space-y-8 min-w-0">
        {/* Breadcrumb & Back Link */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-medium"
          >
            <Link href="/" className="hover:text-primary transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-low" aria-hidden="true" />
            <Link href="/shop" className="hover:text-primary transition-colors">
              Shop
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-low" aria-hidden="true" />
            <Link
              href={`/shop?category=${encodeURIComponent(product.category)}`}
              className="hover:text-primary transition-colors"
            >
              {product.category}
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-low" aria-hidden="true" />
            <span
              className="font-semibold text-high truncate max-w-[200px] sm:max-w-xs"
              aria-current="page"
            >
              {product.name}
            </span>
          </nav>

          <Link
            href="/shop"
            className="inline-flex items-center text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" /> Back
            to Collection
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 xl:gap-14">
          {/* Images Gallery */}
          <div className="space-y-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="aspect-square bg-muted rounded-2xl sm:rounded-3xl overflow-hidden border relative group shadow-sm"
            >
              <StoreImage
                src={mainImage}
                alt={`${product.name} — ${product.category}`}
                fill
                preload
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label={
                  isWished
                    ? `Remove ${product.name} from wishlist`
                    : `Add ${product.name} to wishlist`
                }
                className={`absolute top-4 right-4 p-3 rounded-full backdrop-blur-md transition-all shadow-sm z-10 ${
                  isWished
                    ? "bg-wishlist text-white"
                    : "bg-surface-base/90 text-medium hover:bg-surface-base hover:text-high"
                }`}
              >
                <Heart
                  className={`w-5 h-5 ${isWished ? "fill-current" : ""}`}
                  aria-hidden="true"
                />
              </button>
            </motion.div>

            {product.images && product.images.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5 sm:gap-3">
                {product.images.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`View ${product.name} image ${i + 1}`}
                    onClick={() => setSelectedImage(img)}
                    className={`relative aspect-square rounded-xl overflow-hidden border-2 cursor-pointer transition-all ${
                      mainImage === img
                        ? "border-primary ring-2 ring-primary/20"
                        : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    <StoreImage
                      src={img}
                      alt={`${product.name} — view ${i + 1}`}
                      fill
                      sizes="120px"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Details Info */}
          <div className="flex flex-col space-y-5 sm:space-y-6 min-w-0">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <Link
                  href={`/shop?category=${encodeURIComponent(product.category)}`}
                  className="text-xs font-semibold tracking-wider uppercase text-primary bg-treatment-panel px-3 py-1 rounded-full hover:bg-mint/40 transition-colors"
                >
                  {product.category}
                </Link>
                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                    inStock
                      ? "bg-success-soft text-success border-success-border"
                      : "bg-destructive-soft text-destructive border-destructive-border"
                  }`}
                >
                  {inStock ? "In Stock" : "Out of Stock"}
                </span>
                <div className="flex items-center text-trust-green text-xs font-semibold">
                  <Star className="w-3.5 h-3.5 fill-current mr-1" aria-hidden="true" />
                  {product.rating ?? 0} ({product.reviews?.length || 0} reviews)
                </div>
              </div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-[-0.02em] text-primary">
                {product.name}
              </h1>
              <p className="text-medium text-sm sm:text-base leading-relaxed">
                {product.shortDescription}
              </p>
            </div>

            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-3xl sm:text-4xl font-bold tracking-tight text-primary">
                ₹{product.price.toLocaleString("en-IN")}
              </span>
              {product.originalPrice && (
                <span className="text-lg sm:text-xl text-muted-foreground line-through">
                  ₹{product.originalPrice.toLocaleString("en-IN")}
                </span>
              )}
            </div>

            {/* Value Props */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-5 sm:py-6 border-y border-surface-outline text-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-treatment-panel text-primary flex items-center justify-center shrink-0">
                  <Truck className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-semibold text-high">Free Shipping</p>
                  <p className="text-xs text-medium">3-5 business days</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-treatment-panel text-primary flex items-center justify-center shrink-0">
                  <Shield className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-semibold text-high">Official Warranty</p>
                  <p className="text-xs text-medium">2-Year full coverage</p>
                </div>
              </div>
            </div>

            {/* Action Row */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 pt-2">
              <div className="flex items-center self-start sm:self-auto border rounded-full h-12 px-2 bg-card">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={!inStock || qty <= 1}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-lg font-bold hover:bg-muted disabled:opacity-40"
                  onClick={() => setQty(Math.max(1, qty - 1))}
                >
                  -
                </button>
                <span
                  className="w-10 text-center font-bold text-sm"
                  aria-label={`Quantity ${qty}`}
                >
                  {qty}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={!inStock || qty >= product.stock}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-lg font-bold hover:bg-muted disabled:opacity-40"
                  onClick={() => setQty(Math.min(product.stock, qty + 1))}
                >
                  +
                </button>
              </div>

              <Button
                size="lg"
                disabled={!inStock}
                className="w-full sm:flex-1 h-12 rounded-full font-semibold shadow-sm"
                onClick={handleAddToCart}
              >
                {!inStock ? (
                  "Currently Out of Stock"
                ) : added ? (
                  <>
                    <Check className="w-4 h-4 mr-2" /> Added to Cart!
                  </>
                ) : (
                  <>
                    <ShoppingCart className="w-4 h-4 mr-2" /> Add to Cart - ₹
                    {(product.price * qty).toLocaleString("en-IN")}
                  </>
                )}
              </Button>
            </div>

            {/* Extended Description */}
            <div className="pt-6 sm:pt-8 space-y-4">
              <h2 className="font-bold text-lg text-foreground">
                Overview & Features
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {product.description}
              </p>
              {product.features && product.features.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                  {product.features.map((feature, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2 text-xs font-medium text-foreground bg-muted/40 p-3 rounded-xl border"
                    >
                      <div className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Related Products for Internal Linking & Discovery */}
        {relatedProducts.length > 0 && (
          <section className="pt-10 border-t border-surface-outline space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-primary">
                  More in {product.category}
                </h2>
                <p className="text-xs sm:text-sm text-medium mt-1">
                  Explore complementary products curated from the same collection.
                </p>
              </div>
              <Link
                href={`/shop?category=${encodeURIComponent(product.category)}`}
                className="text-xs sm:text-sm font-semibold text-primary hover:underline"
              >
                View all {product.category}
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {relatedProducts.map((rel) => {
                const relImg = rel.images?.[0] || "";
                const relHref = `/product/${rel.id}`;
                return (
                  <article
                    key={rel.id}
                    className="group rounded-2xl border border-surface-outline bg-surface-base overflow-hidden hover:border-mint shadow-xs hover:shadow-md transition-all flex flex-col"
                  >
                    <Link
                      href={relHref}
                      className="relative aspect-square overflow-hidden bg-muted block"
                    >
                      <StoreImage
                        src={relImg}
                        alt={`${rel.name} — ${rel.category}`}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </Link>
                    <div className="p-4 flex flex-col flex-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-primary-hover mb-1">
                        {rel.category}
                      </span>
                      <h3 className="font-bold text-sm text-high line-clamp-1 mb-2">
                        <Link
                          href={relHref}
                          className="hover:text-primary transition-colors"
                        >
                          {rel.name}
                        </Link>
                      </h3>
                      <div className="flex items-center justify-between mt-auto pt-2.5 border-t border-surface-outline/70">
                        <span className="font-bold text-sm text-primary">
                          ₹{rel.price.toLocaleString("en-IN")}
                        </span>
                        <Link
                          href={relHref}
                          className="text-xs font-semibold text-primary hover:underline"
                        >
                          View
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
