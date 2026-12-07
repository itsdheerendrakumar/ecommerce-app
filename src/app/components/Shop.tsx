"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  Heart,
  Search,
  ArrowUpDown,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useAppStore, type Product } from "@/store/useAppStore";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { getProductsApi } from "@/lib/client-api/product";
import { queryKeys } from "@/constants/query-key";
import { useDebounce } from "@/hooks/useDebounce";
import { StoreImage } from "@/components/common/StoreImage";
import { useIsMounted } from "@/hooks/useIsMounted";

interface ShopProps {
  initialProducts?: Product[];
  initialCategory?: string;
  initialSearch?: string;
  initialSortBy?: string;
}

function buildShopQueryUrl(
  pathname: string,
  {
    category,
    search,
    sortBy,
  }: { category: string; search: string; sortBy: string }
): string {
  const params = new URLSearchParams();
  if (search.trim()) params.set("search", search.trim());
  if (category && category !== "All") params.set("category", category);
  if (sortBy && sortBy !== "featured") params.set("sortBy", sortBy);
  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

function filterProductsLocally(
  products: Product[],
  {
    category,
    search,
    sortBy,
  }: { category?: string; search?: string; sortBy?: string }
): Product[] {
  let list = products;
  if (category && category !== "All") {
    list = list.filter((p) => p.category === category);
  }
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.shortDescription || "").toLowerCase().includes(q)
    );
  }
  if (sortBy === "price-low") {
    list = [...list].sort((a, b) => a.price - b.price);
  } else if (sortBy === "price-high") {
    list = [...list].sort((a, b) => b.price - a.price);
  }
  return list;
}

export default function Shop({
  initialProducts = [],
  initialCategory = "All",
  initialSearch = "",
  initialSortBy = "featured",
}: ShopProps) {
  const { toggleWishlist, wishlist } = useAppStore();
  const router = useRouter();
  const pathname = usePathname();
  const mounted = useIsMounted();

  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [sortBy, setSortBy] = useState(initialSortBy);
  const [prevUrlState, setPrevUrlState] = useState({
    initialSearch,
    initialCategory,
    initialSortBy,
  });

  if (
    prevUrlState.initialSearch !== initialSearch ||
    prevUrlState.initialCategory !== initialCategory ||
    prevUrlState.initialSortBy !== initialSortBy
  ) {
    setPrevUrlState({ initialSearch, initialCategory, initialSortBy });
    setSearchQuery(initialSearch);
    setActiveCategory(initialCategory);
    setSortBy(initialSortBy);
  }

  const debouncedSearch = useDebounce(searchQuery, 400);

  // Keep search and sort in the URL query parameters
  useEffect(() => {
    const nextUrl = buildShopQueryUrl(pathname, {
      category: activeCategory,
      search: debouncedSearch,
      sortBy,
    });
    const currentUrl = buildShopQueryUrl(pathname, {
      category: initialCategory,
      search: initialSearch,
      sortBy: initialSortBy,
    });

    if (nextUrl !== currentUrl) {
      router.replace(nextUrl, { scroll: false });
    }
  }, [
    debouncedSearch,
    activeCategory,
    sortBy,
    initialCategory,
    initialSearch,
    initialSortBy,
    pathname,
    router,
  ]);

  const filterParams = useMemo(
    () => ({
      category: activeCategory !== "All" ? activeCategory : undefined,
      search: debouncedSearch || undefined,
      sortBy: sortBy !== "featured" ? sortBy : undefined,
    }),
    [activeCategory, debouncedSearch, sortBy]
  );

  const initialFilteredProducts = useMemo(
    () => filterProductsLocally(initialProducts, filterParams),
    [initialProducts, filterParams]
  );

  const isUsingInitialFilter =
    activeCategory === initialCategory &&
    debouncedSearch === initialSearch &&
    sortBy === initialSortBy;

  const { data, isLoading } = useQuery({
    queryKey: [queryKeys.products, filterParams],
    queryFn: () => getProductsApi(filterParams),
    enabled: mounted && (!isUsingInitialFilter || initialProducts.length === 0),
    staleTime: 60_000,
  });

  // Fetch unfiltered products once only if SSR did not provide them
  const { data: allData } = useQuery({
    queryKey: [queryKeys.products, "__all_categories__"],
    queryFn: () => getProductsApi(),
    enabled: mounted && initialProducts.length === 0,
    staleTime: 60_000,
  });

  const allProducts = useMemo(
    () => allData?.data?.data ?? initialProducts,
    [allData, initialProducts]
  );
  const filteredProducts = useMemo(
    () => data?.data?.data ?? initialFilteredProducts,
    [data, initialFilteredProducts]
  );

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(allProducts.map((p) => p.category)))],
    [allProducts]
  );

  const activeHeading =
    activeCategory !== "All"
      ? `${activeCategory} Collection`
      : "The Curated Collection";

  return (
    <div className="flex flex-col bg-surface-base text-high w-full min-w-0">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 space-y-6 sm:space-y-8 min-w-0">
        {/* Banner */}
        <section className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-hero-surface to-hero-surface-deep p-6 sm:p-8 md:p-12 text-white shadow-[0_20px_50px_rgba(11,56,62,0.18)] border border-white/10">
          <div className="hidden" />
          <div className="relative z-10 max-w-2xl space-y-2.5 sm:space-y-3">
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold tracking-[-0.025em]">
              {activeHeading}
            </h1>
            <p className="text-white/80 text-xs sm:text-sm md:text-base font-normal leading-relaxed">
              Discover precision-engineered electronics, timeless wearables, and ergonomic essentials designed for peak modern performance.
            </p>
          </div>
        </section>

        {/* Filter Controls Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
          {/* Horizontal Category Filter Pills */}
          <nav
            aria-label="Category Filters"
            className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0 scrollbar-none w-full lg:w-auto min-w-0"
          >
            {categories.map((cat) => {
              const count =
                cat === "All"
                  ? allProducts.length
                  : allProducts.filter((p) => p.category === cat).length;
              const isActive = activeCategory === cat;
              const categoryHref = buildShopQueryUrl(pathname, {
                category: cat,
                search: debouncedSearch,
                sortBy,
              });

              return (
                <Link
                  key={cat}
                  href={categoryHref}
                  scroll={false}
                  onClick={() => setActiveCategory(cat)}
                  aria-current={isActive ? "page" : undefined}
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-all border ${
                    isActive
                      ? "bg-primary text-primary-foreground border-primary shadow-xs"
                      : "bg-surface-base text-high border-surface-outline hover:bg-surface-dim"
                  }`}
                >
                  <span>{cat}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      isActive
                        ? "bg-primary-foreground/20 text-primary-foreground font-bold"
                        : "bg-background text-muted-foreground"
                    }`}
                  >
                    {count}
                  </span>
                </Link>
              );
            })}
          </nav>

          {/* Search & Sort Controls */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 shrink-0 w-full lg:w-auto text-xs">
            {/* Search Input */}
            <div className="relative w-full sm:w-64">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search products"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-9 pl-8 pr-7 rounded-full border bg-card text-xs text-foreground focus:ring-2 focus:ring-primary/20 outline-none placeholder:text-muted-foreground/60"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search query"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Sort Selector */}
            <div className="flex items-center gap-1.5 bg-card border rounded-lg px-2.5 py-1.5 h-9 w-full sm:w-auto">
              <ArrowUpDown
                className="w-3.5 h-3.5 text-muted-foreground shrink-0"
                aria-hidden="true"
              />
              <select
                aria-label="Sort products"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full sm:w-auto bg-transparent text-xs font-semibold focus:outline-none cursor-pointer"
              >
                <option value="featured">Featured</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="rating">Top Rated</option>
              </select>
            </div>
          </div>
        </div>

        {/* Product Grid Area */}
        {isLoading && filteredProducts.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div
                key={i}
                className="h-80 rounded-2xl bg-muted/40 animate-pulse border"
              />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-16 sm:py-20 px-4 sm:px-8 rounded-2xl border border-dashed bg-card space-y-3">
            <SlidersHorizontal
              className="w-8 h-8 mx-auto text-muted-foreground"
              aria-hidden="true"
            />
            <h2 className="font-bold text-base text-foreground">
              No matching products found
            </h2>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              We couldn&apos;t find any products matching your filters. Try clearing your search query or choosing another category.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="rounded-full mt-2"
              onClick={() => {
                setActiveCategory("All");
                setSearchQuery("");
                setSortBy("featured");
                router.replace(pathname, { scroll: false });
              }}
            >
              Reset Filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {filteredProducts.map((product, index) => {
              const isWished = mounted && wishlist.includes(product.id);
              const primaryImg = product.images?.[0] || "";
              const productHref = `/product/${product.id}`;

              return (
                <motion.article
                  key={product.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: (index % 8) * 0.04 }}
                  className="group bg-surface-base rounded-2xl overflow-hidden border border-surface-outline hover:border-mint shadow-[0_2px_10px_rgba(11,56,62,0.04)] hover:shadow-[0_22px_48px_rgba(11,56,62,0.12)] transition-all duration-300 flex flex-col"
                >
                  {/* Thumbnail */}
                  <div className="relative aspect-square overflow-hidden bg-muted">
                    <Link
                      href={productHref}
                      aria-label={`View ${product.name}`}
                      className="block w-full h-full relative"
                    >
                      <StoreImage
                        src={primaryImg}
                        alt={`${product.name} — ${product.category}`}
                        fill
                        preload={index < 4}
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </Link>

                    {product.status === "draft" ? (
                      <span className="absolute top-3 left-3 bg-warning text-warning-foreground text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-xs pointer-events-none">
                        Draft
                      </span>
                    ) : product.originalPrice ? (
                      <span className="absolute top-3 left-3 bg-wishlist text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-xs pointer-events-none">
                        Sale
                      </span>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => toggleWishlist(product.id)}
                      aria-label={
                        isWished
                          ? `Remove ${product.name} from wishlist`
                          : `Add ${product.name} to wishlist`
                      }
                      className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md transition-all shadow-xs z-10 ${
                        isWished
                          ? "bg-wishlist text-white"
                          : "bg-surface-base/90 text-medium hover:bg-surface-base hover:text-high"
                      }`}
                      title={
                        isWished ? "Remove from wishlist" : "Add to wishlist"
                      }
                    >
                      <Heart
                        className={`w-4 h-4 ${isWished ? "fill-current" : ""}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  {/* Body */}
                  <div className="p-4 flex flex-col flex-1">
                    <Link
                      href={`/shop?category=${encodeURIComponent(product.category)}`}
                      className="text-[11px] font-semibold text-primary-hover uppercase tracking-wider mb-1 hover:underline w-fit"
                    >
                      {product.category}
                    </Link>

                    <h2 className="font-bold text-base text-high line-clamp-1 mb-1">
                      <Link
                        href={productHref}
                        className="hover:text-primary transition-colors"
                      >
                        {product.name}
                      </Link>
                    </h2>

                    <p className="text-xs text-medium line-clamp-2 leading-relaxed mb-4">
                      {product.shortDescription}
                    </p>

                    {/* Price & Action */}
                    <div className="flex items-baseline justify-between mt-auto pt-3 border-t border-surface-outline/70">
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-bold text-base text-primary">
                          ₹{product.price.toLocaleString("en-IN")}
                        </span>
                        {product.originalPrice && (
                          <span className="text-xs text-muted-foreground line-through">
                            ₹{product.originalPrice.toLocaleString("en-IN")}
                          </span>
                        )}
                      </div>

                      <Link href={productHref}>
                        <Button
                          size="sm"
                          variant="secondary"
                          className="rounded-full text-xs font-semibold h-8 px-3.5 hover:bg-primary hover:text-primary-foreground transition-colors"
                        >
                          View
                        </Button>
                      </Link>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
