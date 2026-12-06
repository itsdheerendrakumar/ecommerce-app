"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Heart, Search, ArrowUpDown, SlidersHorizontal, X } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { getProductsApi } from "@/lib/client-api/product";
import { queryKeys } from "@/constants/query-key";
import { useDebounce } from "@/hooks/useDebounce";

export default function Shop() {
  const { toggleWishlist, wishlist } = useAppStore();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlSearch = searchParams.get("search") || "";
  const urlCategory = searchParams.get("category") || "All";
  const urlSortBy = searchParams.get("sortBy") || "featured";

  const [searchQuery, setSearchQuery] = useState(urlSearch);
  const [activeCategory, setActiveCategory] = useState(urlCategory);
  const [sortBy, setSortBy] = useState(urlSortBy);

  const debouncedSearch = useDebounce(searchQuery, 400);

  // Sync state if URL changes externally (e.g. browser back/forward)
  useEffect(() => {
    const s = searchParams.get("search") || "";
    const c = searchParams.get("category") || "All";
    const b = searchParams.get("sortBy") || "featured";
    if (s !== searchQuery && s !== debouncedSearch) setSearchQuery(s);
    if (c !== activeCategory) setActiveCategory(c);
    if (b !== sortBy) setSortBy(b);
  }, [searchParams]);

  // Keep search and category in the URL query parameters
  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());

    if (debouncedSearch && debouncedSearch.trim()) {
      params.set("search", debouncedSearch.trim());
    } else {
      params.delete("search");
    }

    if (activeCategory && activeCategory !== "All") {
      params.set("category", activeCategory);
    } else {
      params.delete("category");
    }

    if (sortBy && sortBy !== "featured") {
      params.set("sortBy", sortBy);
    } else {
      params.delete("sortBy");
    }

    const newQuery = params.toString();
    const currentQuery = searchParams.toString();
    if (newQuery !== currentQuery) {
      router.replace(newQuery ? `${pathname}?${newQuery}` : pathname, { scroll: false });
    }
  }, [debouncedSearch, activeCategory, sortBy, pathname, router, searchParams]);

  const filterParams = useMemo(() => ({
    category: activeCategory !== "All" ? activeCategory : undefined,
    search: debouncedSearch || undefined,
    sortBy: sortBy !== "featured" ? sortBy : undefined,
  }), [activeCategory, debouncedSearch, sortBy]);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: [queryKeys.products, filterParams],
    queryFn: () => getProductsApi(filterParams),
  });

  // Fetch unfiltered products once to derive the category list
  const { data: allData } = useQuery({
    queryKey: [queryKeys.products, "__all_categories__"],
    queryFn: () => getProductsApi(),
    staleTime: 60_000,
  });

  const allProducts = useMemo(() => allData?.data?.data || [], [allData]);
  const filteredProducts = useMemo(() => data?.data?.data || [], [data]);

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(allProducts.map((p) => p.category)))],
    [allProducts]
  );

  return (
    <div className="flex flex-col bg-surface-base text-high w-full min-w-0">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 space-y-6 sm:space-y-8 min-w-0">
        {/* Banner */}
        <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-hero-surface to-hero-surface-deep p-6 sm:p-8 md:p-12 text-white shadow-[0_20px_50px_rgba(11,56,62,0.18)] border border-white/10">
          <div className="hidden" />
          <div className="relative z-10 max-w-2xl space-y-2.5 sm:space-y-3">
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold tracking-[-0.025em]">The Curated Collection</h1>
            <p className="text-white/80 text-xs sm:text-sm md:text-base font-normal leading-relaxed">
              Discover precision-engineered electronics, timeless wearables, and ergonomic essentials designed for peak modern performance.
            </p>
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
          {/* Horizontal Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0 scrollbar-none w-full lg:w-auto min-w-0">
            {categories.map((cat) => {
              const count =
                cat === "All"
                  ? allProducts.length
                  : allProducts.filter((p) => p.category === cat).length;
              const isActive = activeCategory === cat;

              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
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
                </button>
              );
            })}
          </div>

          {/* Search & Sort Controls */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 shrink-0 w-full lg:w-auto text-xs">
            {/* Search Input */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-9 pl-8 pr-7 rounded-full border bg-card text-xs text-foreground focus:ring-2 focus:ring-primary/20 outline-none placeholder:text-muted-foreground/60"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Sort Selector */}
            <div className="flex items-center gap-1.5 bg-card border rounded-lg px-2.5 py-1.5 h-9 w-full sm:w-auto">
              <ArrowUpDown className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              <select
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
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="h-80 rounded-2xl bg-muted/40 animate-pulse border" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-16 sm:py-20 px-4 sm:px-8 rounded-2xl border border-dashed bg-card space-y-3">
            <SlidersHorizontal className="w-8 h-8 mx-auto text-muted-foreground" />
            <h3 className="font-bold text-base text-foreground">No matching products found</h3>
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
              }}
            >
              Reset Filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {filteredProducts.map((product, index) => {
              const isWished = wishlist.includes(product.id);
              const primaryImg = product.images?.[0] || "";

              return (
                <motion.div
                  key={product.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: (index % 8) * 0.04 }}
                  className="group bg-surface-base rounded-2xl overflow-hidden border border-surface-outline hover:border-mint shadow-[0_2px_10px_rgba(11,56,62,0.04)] hover:shadow-[0_22px_48px_rgba(11,56,62,0.12)] transition-all duration-300 flex flex-col"
                >
                  {/* Thumbnail */}
                  <div
                    className="relative aspect-square overflow-hidden bg-muted cursor-pointer"
                    onClick={() => router.push(`/product/${product.id}`)}
                  >
                    <img
                      src={primaryImg}
                      alt={product.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />

                    {product.status === "draft" ? (
                      <span className="absolute top-3 left-3 bg-warning text-warning-foreground text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-xs">
                        Draft
                      </span>
                    ) : product.originalPrice ? (
                      <span className="absolute top-3 left-3 bg-wishlist text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-xs">
                        Sale
                      </span>
                    ) : null}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleWishlist(product.id);
                      }}
                      className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md transition-all shadow-xs ${
                        isWished
                          ? "bg-wishlist text-white"
                          : "bg-surface-base/90 text-medium hover:bg-surface-base hover:text-high"
                      }`}
                      title={isWished ? "Remove from wishlist" : "Add to wishlist"}
                    >
                      <Heart className={`w-4 h-4 ${isWished ? "fill-current" : ""}`} />
                    </button>
                  </div>

                  {/* Body */}
                  <div className="p-4 flex flex-col flex-1">
                    <span className="text-[11px] font-semibold text-primary-hover uppercase tracking-wider mb-1">
                      {product.category}
                    </span>

                    <h3
                      className="font-bold text-base text-high line-clamp-1 cursor-pointer hover:text-primary transition-colors mb-1"
                      onClick={() => router.push(`/product/${product.id}`)}
                    >
                      {product.name}
                    </h3>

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

                      <Button
                        size="sm"
                        variant="secondary"
                        className="rounded-full text-xs font-semibold h-8 px-3.5 hover:bg-primary hover:text-primary-foreground transition-colors"
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/product/${product.id}`);
                        }}
                      >
                        View
                      </Button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
