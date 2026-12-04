"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight, Truck, ShieldCheck, ShoppingBag, Star, Heart } from "lucide-react";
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
        <div className="flex flex-col bg-background text-foreground">
            {/* Hero Section */}
            <section className="relative w-full min-h-[65dvh] lg:min-h-[78dvh] flex items-center bg-muted/20 overflow-hidden">
                <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/3 w-[min(600px,90vw)] h-[min(600px,90vw)] bg-primary/15 rounded-full blur-[120px] pointer-events-none" />
                <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/3 w-[min(500px,80vw)] h-[min(500px,80vw)] bg-indigo-500/15 rounded-full blur-[120px] pointer-events-none" />

                <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center relative z-10 py-10 sm:py-16 lg:py-24">
                    <motion.div
                        initial={{ opacity: 0, x: -40 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.6 }}
                        className="space-y-5 sm:space-y-6 min-w-0"
                    >
                        <h1 className="text-3xl sm:text-5xl lg:text-6xl xl:text-7xl font-black tracking-tight leading-[1.1] text-foreground">
                            Elevate Your <br />
                            <span className="bg-clip-text text-transparent bg-gradient-to-r from-primary to-indigo-600">
                                Lifestyle.
                            </span>
                        </h1>
                        <p className="text-sm sm:text-base lg:text-lg text-muted-foreground leading-relaxed max-w-lg">
                            Explore our handpicked curation of flagship electronics, ergonomic furniture, and modern essentials. Fast delivery and certified quality.
                        </p>
                        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4 pt-2">
                            <Link href="/shop" className="w-full sm:w-auto">
                                <Button size="lg" className="w-full sm:w-auto h-11 sm:h-12 px-6 sm:px-8 rounded-full font-bold shadow-md shadow-primary/20">
                                    Shop Collection <ArrowRight className="ml-2 w-4 h-4" />
                                </Button>
                            </Link>
                            <Link href="/shop" className="w-full sm:w-auto">
                                <Button size="lg" variant="outline" className="w-full sm:w-auto h-11 sm:h-12 px-6 sm:px-8 rounded-full font-semibold border-2">
                                    Browse Catalog
                                </Button>
                            </Link>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-5 sm:pt-6 border-t">
                            <div className="flex items-center text-amber-500 text-xs font-bold shrink-0">
                                {[1, 2, 3, 4, 5].map((i) => (
                                    <Star key={i} className="w-4 h-4 fill-current" />
                                ))}
                            </div>
                            <p className="text-xs font-semibold text-muted-foreground">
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
                        <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] lg:aspect-square rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl border-2">
                            <img
                                src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200&q=80"
                                alt="Store Collection"
                                className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                        </div>

                        <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 lg:-bottom-6 lg:-left-6 bg-card/95 backdrop-blur-md p-3.5 sm:p-5 rounded-xl sm:rounded-2xl shadow-xl border flex items-center gap-3">
                            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                <Truck className="w-5 h-5 sm:w-6 sm:h-6" />
                            </div>
                            <div>
                                <h4 className="font-bold text-xs sm:text-sm">Swift Delivery</h4>
                                <p className="text-[11px] sm:text-xs text-muted-foreground">Doorstep fulfillment</p>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* Featured Items */}
            <section className="py-12 sm:py-16 lg:py-20 bg-background border-t">
                <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
                    <div className="flex flex-wrap justify-between items-end gap-3">
                        <div>
                            <span className="text-xs font-bold uppercase tracking-wider text-primary">Trending Now</span>
                            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">Featured Products</h2>
                        </div>
                        <Link href="/shop" className="text-sm font-semibold text-primary hover:underline flex items-center shrink-0">
                            View All <ArrowRight className="w-4 h-4 ml-1" />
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
                                    className="group rounded-2xl border bg-card overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col"
                                >
                                    <div className="relative aspect-square overflow-hidden bg-muted">
                                        <img
                                            src={primaryImage}
                                            alt={product.name}
                                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => toggleWishlist(product.id)}
                                            className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md transition-all ${isWished
                                                ? "bg-rose-500 text-white"
                                                : "bg-background/80 text-muted-foreground hover:text-foreground"
                                                }`}
                                        >
                                            <Heart className={`w-4 h-4 ${isWished ? "fill-current" : ""}`} />
                                        </button>
                                    </div>
                                    <div className="p-4 flex flex-col flex-1">
                                        <span className="text-[10px] font-bold uppercase text-primary mb-1">
                                            {product.category}
                                        </span>
                                        <h3 className="font-bold text-sm line-clamp-1 mb-2">{product.name}</h3>
                                        <div className="flex justify-between items-center mt-auto pt-2">
                                            <span className="font-black text-base">₹{product.price.toLocaleString("en-IN")}</span>
                                            <Link href={`/product/${product.id}`}>
                                                <Button size="sm" variant="outline" className="rounded-full text-xs font-semibold h-7 px-3">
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

            {/* Features Grid */}
            <section className="py-12 sm:py-16 bg-muted/30 border-t">
                <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                    <div className="p-6 rounded-2xl bg-card border flex items-start gap-4">
                        <div className="p-3 bg-primary/10 text-primary rounded-xl shrink-0">
                            <Truck className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="font-bold text-sm mb-1">Free Delivery Across India</h3>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                                Complimentary shipping on orders over ₹500 with real-time package tracking.
                            </p>
                        </div>
                    </div>

                    <div className="p-6 rounded-2xl bg-card border flex items-start gap-4">
                        <div className="p-3 bg-primary/10 text-primary rounded-xl shrink-0">
                            <ShieldCheck className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="font-bold text-sm mb-1">Official Brand Warranty</h3>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                                100% authentic merchandise backed by a 2-year comprehensive defect warranty.
                            </p>
                        </div>
                    </div>

                    <div className="p-6 rounded-2xl bg-card border flex items-start gap-4">
                        <div className="p-3 bg-primary/10 text-primary rounded-xl shrink-0">
                            <ShoppingBag className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="font-bold text-sm mb-1">Hassle-Free Returns</h3>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                                30-day money-back guarantee with complimentary courier pickup from your address.
                            </p>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
