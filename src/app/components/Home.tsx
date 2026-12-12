"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowRight, Heart, Tag } from "lucide-react";
import { useAppStore, type Product } from "@/store/useAppStore";
import { useQuery } from "@tanstack/react-query";
import { getProductsApi } from "@/lib/client-api/product";
import { queryKeys } from "@/constants/query-key";
import { StoreImage } from "@/components/common/StoreImage";
import { useIsMounted } from "@/hooks/useIsMounted";
import HomeHero from "@/app/components/HomeHero";

interface HomeProps {
  initialProducts?: Product[];
  categories?: Array<{ name: string; count: number }>;
}

export default function Home({
  initialProducts = [],
  categories = [],
}: HomeProps) {
  const { wishlist, toggleWishlist } = useAppStore();
  const mounted = useIsMounted();

  const { data, isLoading } = useQuery({
    queryKey: [queryKeys.products],
    queryFn: () => getProductsApi(),
    enabled: mounted && initialProducts.length === 0,
    staleTime: 60_000,
  });

  const products = data?.data?.data ?? initialProducts;
  const trending = products.slice(0, 4);

  return (
    <div className="flex flex-col bg-surface-base text-high">
      <HomeHero />

      {/* Featured Items */}
      <section className="py-16 sm:py-20 lg:py-24 bg-surface-base border-t border-surface-outline">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
          <div className="flex flex-wrap justify-between items-end gap-4 pb-6 border-b border-surface-outline">
            <div>
              <span className="inline-block text-xs font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-lg bg-heading-highlight text-primary">
                Trending Now
              </span>
              <h2 className="text-2xl sm:text-4xl font-semibold tracking-[-0.025em] leading-tight text-primary mt-2">
                Featured Products
              </h2>
            </div>
            <Link
              href="/shop"
              className="h-[38px] px-4 rounded-full text-sm font-semibold inline-flex items-center justify-center transition-all border border-surface-outline hover:border-primary text-primary bg-surface-base shadow-2xs shrink-0"
            >
              View All <ArrowRight className="w-4 h-4 ml-1.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6">
            {isLoading && trending.length === 0 ? (
              [1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-72 rounded-2xl bg-muted/40 animate-pulse border"
                />
              ))
            ) : (
              trending.map((product) => {
                const isWished = mounted && wishlist.includes(product.id);
                const primaryImage = product.images?.[0] || "";
                const productHref = `/product/${product.id}`;

                return (
                  <article
                    key={product.id}
                    className="group rounded-2xl border border-surface-outline bg-surface-base overflow-hidden shadow-[0_2px_10px_rgba(11,56,62,0.04)] hover:shadow-[0_22px_48px_rgba(11,56,62,0.12)] transition-all duration-300 flex flex-col"
                  >
                    <div className="relative aspect-square overflow-hidden bg-surface-elevated">
                      <Link
                        href={productHref}
                        aria-label={`View ${product.name}`}
                        className="block w-full h-full relative"
                      >
                        <StoreImage
                          src={primaryImage}
                          alt={`${product.name} — ${product.category}`}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(product.id)}
                        aria-label={
                          isWished
                            ? `Remove ${product.name} from wishlist`
                            : `Add ${product.name} to wishlist`
                        }
                        className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md transition-all z-10 ${isWished
                            ? "bg-wishlist text-white"
                            : "bg-surface-base/90 text-medium hover:text-high"
                          }`}
                      >
                        <Heart
                          className={`w-4 h-4 ${isWished ? "fill-current" : ""}`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                    <div className="p-4 flex flex-col flex-1">
                      <Link
                        href={`/shop?category=${encodeURIComponent(product.category)}`}
                        className="text-[11px] font-semibold uppercase tracking-wider text-primary-hover hover:underline mb-1 w-fit"
                      >
                        {product.category}
                      </Link>
                      <h3 className="font-bold text-base text-high line-clamp-1 mb-2">
                        <Link
                          href={productHref}
                          className="hover:text-primary transition-colors"
                        >
                          {product.name}
                        </Link>
                      </h3>
                      <div className="flex justify-between items-center mt-auto pt-3 border-t border-surface-outline/70">
                        <span className="font-bold text-base text-primary">
                          ₹{product.price.toLocaleString("en-IN")}
                        </span>
                        <Link href={productHref}>
                          <Button
                            size="sm"
                            variant="outline"
                            className="rounded-full text-xs font-semibold h-8 px-4 hover:bg-primary hover:text-primary-foreground hover:border-primary"
                          >
                            Details
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Browse by Category */}
      {categories.length > 0 && (
        <section className="py-12 sm:py-16 bg-surface-dim border-t border-surface-outline">
          <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="inline-block text-xs font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-lg bg-treatment-panel text-primary">
                  Collections
                </span>
                <h2 className="text-xl sm:text-3xl font-semibold tracking-[-0.02em] text-primary mt-2">
                  Shop by Category
                </h2>
              </div>
              <Link
                href="/shop"
                className="text-xs sm:text-sm font-semibold text-primary hover:underline inline-flex items-center gap-1"
              >
                Explore all categories <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
              {categories.map((cat) => (
                <Link
                  key={cat.name}
                  href={`/shop?category=${encodeURIComponent(cat.name)}`}
                  className="group rounded-2xl border border-surface-outline bg-surface-base p-4 hover:border-primary hover:shadow-md transition-all flex flex-col justify-between gap-3"
                >
                  <div className="w-9 h-9 rounded-xl bg-treatment-panel text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                    <Tag className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-high group-hover:text-primary transition-colors">
                      {cat.name}
                    </h3>
                    <p className="text-xs text-medium mt-0.5">
                      {cat.count} {cat.count === 1 ? "product" : "products"}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
