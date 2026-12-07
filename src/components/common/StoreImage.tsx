"use client";

import Image from "next/image";
import { Package } from "lucide-react";
import { isOptimizableImageUrl } from "@/lib/seo";
import { cn } from "@/lib/utils";

interface StoreImageProps {
  src?: string | null;
  alt: string;
  fill?: boolean;
  width?: number;
  height?: number;
  sizes?: string;
  preload?: boolean;
  loading?: "lazy" | "eager";
  className?: string;
}

export function StoreImage({
  src,
  alt,
  fill = false,
  width,
  height,
  sizes,
  preload = false,
  loading = "lazy",
  className,
}: StoreImageProps) {
  if (!src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          "flex items-center justify-center bg-surface-elevated text-muted-foreground",
          fill ? "absolute inset-0 w-full h-full" : "w-full h-full",
          className
        )}
      >
        <Package className="w-8 h-8 opacity-40" aria-hidden="true" />
      </div>
    );
  }

  if (isOptimizableImageUrl(src)) {
    return (
      <Image
        src={src}
        alt={alt}
        fill={fill}
        width={fill ? undefined : width}
        height={fill ? undefined : height}
        sizes={sizes}
        preload={preload}
        loading={preload ? undefined : loading}
        className={className}
      />
    );
  }

  // Fallback <img> for external hosts outside next.config.ts remotePatterns
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading={preload ? "eager" : loading}
      fetchPriority={preload ? "high" : undefined}
      className={className}
    />
  );
}
