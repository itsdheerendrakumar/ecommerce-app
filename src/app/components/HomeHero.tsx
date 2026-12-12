"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Star, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StoreImage } from "@/components/common/StoreImage";

const HERO_TILES = [
  { name: "Leather backpack", src: "/images/hero-backpack.jpg", box: "row-span-2 rounded-t-full rounded-b-[28px]" },
  { name: "Cashmere sweater", src: "/images/hero-sweater.jpg", box: "rounded-[28px]" },
  { name: "Soy wax candle", src: "/images/hero-candle.jpg", box: "rounded-[28px]" },
];

export default function HomeHero() {
  return (
    <section className="relative w-full min-h-[65dvh] lg:min-h-[78dvh] flex items-center bg-sidebar text-foreground overflow-hidden">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center relative z-10 py-10 sm:py-16 lg:py-24">
        <motion.div initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }} className="space-y-5 sm:space-y-6 min-w-0">
          <h1 className="text-4xl sm:text-5xl lg:text-[60px] font-bold tracking-[-0.03em] leading-[1.08]">Elevate Your <br /><span className="inline-block mt-1 px-3 py-0.5 rounded-xl bg-heading-highlight text-primary">Lifestyle.</span></h1>
          <p className="text-sm sm:text-base lg:text-lg text-muted-foreground leading-relaxed max-w-lg">Explore our handpicked curation of flagship electronics, ergonomic furniture, and modern essentials. Fast delivery and certified quality.</p>
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4 pt-2">
            <Link href="/shop" className="w-full sm:w-auto"><Button size="lg" className="w-full sm:w-auto h-12 sm:h-13 px-7 sm:px-8 rounded-full font-bold text-base shadow-lg">Shop Collection <ArrowRight className="ml-2 w-4 h-4" /></Button></Link>
            <Link href="/shop" className="w-full sm:w-auto"><Button size="lg" variant="outline" className="w-full sm:w-auto h-12 sm:h-13 px-7 sm:px-8 rounded-full font-semibold text-base">Browse Catalog</Button></Link>
          </div>
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-5 sm:pt-6 border-t border-border">
            <div className="flex items-center text-trust-green shrink-0" aria-label="5 out of 5 star customer trust rating">{[1, 2, 3, 4, 5].map((i) => <Star key={i} className="w-4 h-4 fill-current" aria-hidden="true" />)}</div>
            <p className="text-xs font-medium text-muted-foreground">Trusted by 50,000+ satisfied customers worldwide</p>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, delay: 0.15 }} className="relative mt-2 lg:mt-0">
          <div className="grid grid-cols-[1.3fr_1fr] grid-rows-2 gap-3 sm:gap-4 h-[360px] sm:h-[480px] lg:h-[560px]">
            {HERO_TILES.map((tile, i) => <Link key={tile.name} href="/shop" aria-label={`Shop ${tile.name}`} className={`group relative overflow-hidden bg-accent border border-border ${tile.box}`}><StoreImage src={tile.src} alt={tile.name} fill preload={i === 0} sizes="(max-width: 1024px) 60vw, 30vw" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" /></Link>)}
          </div>
          <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 lg:-bottom-6 lg:-left-6 bg-card/95 backdrop-blur-md p-3.5 sm:p-5 rounded-2xl shadow-lg border border-border flex items-center gap-3">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-accent text-primary flex items-center justify-center shrink-0"><Truck className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" /></div>
            <div><p className="font-bold text-xs sm:text-sm text-primary">Swift Delivery</p><p className="text-[11px] sm:text-xs text-muted-foreground">Doorstep fulfillment</p></div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
