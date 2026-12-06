"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight, Truck, Star, Heart } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { useQuery } from "@tanstack/react-query";
import { getProductsApi } from "@/lib/client-api/product";
import { queryKeys } from "@/constants/query-key";

export default function Home() {
    const { wishlist, toggleWishlist } = useAppStore();

    const { data, isLoading } = useQuery({
        queryKey: [queryKeys.products],
        queryFn: () => getProductsApi(),
    });

    const products = data?.data?.data || [];
    const trending = products.slice(0, 4);

    return (
        <div className="flex flex-col bg-surface-base text-high">
            {/* Hero Section */}
            <section className="relative w-full min-h-[65dvh] lg:min-h-[78dvh] flex items-center bg-hero-canvas bg-gradient-to-b from-hero-canvas/95 via-hero-surface/85 to-hero-surface-deep text-white overflow-hidden">
                <div className="hidden" />
                <div className="hidden" />

                <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center relative z-10 py-10 sm:py-16 lg:py-24">
                    <motion.div
                        initial={{ opacity: 0, x: -40 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.6 }}
                        className="space-y-5 sm:space-y-6 min-w-0"
                    >
                        <h1 className="text-4xl sm:text-5xl lg:text-[60px] font-bold tracking-[-0.03em] leading-[1.08] text-white">
                            Elevate Your <br />
                            <span className="inline-block mt-1 px-3 py-0.5 rounded-xl bg-secondary/20 text-secondary">
                                Lifestyle.
                            </span>
                        </h1>
                        <p className="text-sm sm:text-base lg:text-lg text-white/80 font-normal leading-relaxed max-w-lg">
                            Explore our handpicked curation of flagship electronics, ergonomic furniture, and modern essentials. Fast delivery and certified quality.
                        </p>
                        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4 pt-2">
                            <Link href="/shop" className="w-full sm:w-auto">
                                <Button size="lg" variant="secondary" className="w-full sm:w-auto h-12 sm:h-13 px-7 sm:px-8 rounded-full font-bold text-base shadow-lg">
                                    Shop Collection <ArrowRight className="ml-2 w-4 h-4" />
                                </Button>
                            </Link>
                            <Link href="/shop" className="w-full sm:w-auto">
                                <Button size="lg" variant="outline" className="w-full sm:w-auto h-12 sm:h-13 px-7 sm:px-8 rounded-full font-semibold text-base text-white border-[1.5px] border-white/55 bg-white/5 hover:bg-white/15 hover:text-white hover:border-white/75">
                                    Browse Catalog
                                </Button>
                            </Link>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-5 sm:pt-6 border-t border-white/15">
                            <div className="flex items-center text-trust-green text-xs font-bold shrink-0">
                                {[1, 2, 3, 4, 5].map((i) => (
                                    <Star key={i} className="w-4 h-4 fill-current" />
                                ))}
                            </div>
                            <p className="text-xs font-medium text-white/80">
                                Trusted by 50,000+ satisfied customers worldwide
                            </p>
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.6, delay: 0.15 }}
                        className="relative mt-2 lg:mt-0"
                    >
                        <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] lg:aspect-square rounded-[28px] overflow-hidden shadow-[0_25px_60px_-15px_rgba(0,0,0,0.45)] border border-white/15">
                            <img
                                src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200&q=80"
                                alt="Store Collection"
                                className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-hero-canvas/65 via-transparent to-transparent" />
                        </div>

                        <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 lg:-bottom-6 lg:-left-6 bg-surface-base/95 backdrop-blur-md p-3.5 sm:p-5 rounded-2xl shadow-[0_20px_50px_rgba(11,56,62,0.18)] border border-surface-outline flex items-center gap-3 text-high">
                            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-treatment-panel text-primary flex items-center justify-center shrink-0">
                                <Truck className="w-5 h-5 sm:w-6 sm:h-6" />
                            </div>
                            <div>
                                <h4 className="font-bold text-xs sm:text-sm text-primary">Swift Delivery</h4>
                                <p className="text-[11px] sm:text-xs text-medium">Doorstep fulfillment</p>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* Featured Items */}
            <section className="py-16 sm:py-20 lg:py-24 bg-surface-base border-t border-surface-outline">
                <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
                    <div className="flex flex-wrap justify-between items-end gap-4 pb-6 border-b border-surface-outline">
                        <div>
                            <span className="inline-block text-xs font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-lg bg-heading-highlight text-primary">Trending Now</span>
                            <h2 className="text-2xl sm:text-4xl font-semibold tracking-[-0.025em] leading-tight text-primary mt-2">Featured Products</h2>
                        </div>
                        <Link href="/shop" className="h-[38px] px-4 rounded-full text-sm font-semibold inline-flex items-center justify-center transition-all border border-surface-outline hover:border-primary text-primary bg-surface-base shadow-2xs shrink-0">
                            View All <ArrowRight className="w-4 h-4 ml-1.5" />
                        </Link>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6">
                        {isLoading ? (
                            [1, 2, 3, 4].map((i) => (
                                <div key={i} className="h-72 rounded-2xl bg-muted/40 animate-pulse border" />
                            ))
                        ) : trending.map((product) => {
                            const isWished = wishlist.includes(product.id);
                            const primaryImage = product.images?.[0] || "";
                            return (
                                <div
                                    key={product.id}
                                    className="group rounded-2xl border border-surface-outline bg-surface-base overflow-hidden shadow-[0_2px_10px_rgba(11,56,62,0.04)] hover:shadow-[0_22px_48px_rgba(11,56,62,0.12)] transition-all duration-300 flex flex-col"
                                >
                                    <div className="relative aspect-square overflow-hidden bg-surface-elevated">
                                        <img
                                            src={primaryImage}
                                            alt={product.name}
                                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => toggleWishlist(product.id)}
                                            className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md transition-all ${isWished
                                                ? "bg-wishlist text-white"
                                                : "bg-surface-base/90 text-medium hover:text-high"
                                                }`}
                                        >
                                            <Heart className={`w-4 h-4 ${isWished ? "fill-current" : ""}`} />
                                        </button>
                                    </div>
                                    <div className="p-4 flex flex-col flex-1">
                                        <span className="text-[11px] font-semibold uppercase tracking-wider text-primary-hover mb-1">
                                            {product.category}
                                        </span>
                                        <h3 className="font-bold text-base text-high line-clamp-1 mb-2">{product.name}</h3>
                                        <div className="flex justify-between items-center mt-auto pt-3 border-t border-surface-outline/70">
                                            <span className="font-bold text-base text-primary">₹{product.price.toLocaleString("en-IN")}</span>
                                            <Link href={`/product/${product.id}`}>
                                                <Button size="sm" variant="outline" className="rounded-full text-xs font-semibold h-8 px-4 hover:bg-primary hover:text-primary-foreground hover:border-primary">
                                                    Details
                                                </Button>
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>
        </div>
    );
}
