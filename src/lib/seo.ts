export const SITE_NAME = "Ecommerce";
export const DEFAULT_SITE_URL = "https://ecommerce.dheerendrakumar.in";

export function getSiteUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.SITE_URL,
    process.env.APP_URL,
  ];

  for (const candidate of candidates) {
    const trimmed = candidate?.trim();
    if (!trimmed) continue;
    try {
      const parsed = new URL(trimmed);
      if (parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1") {
        return parsed.origin;
      }
    } catch {
      // Ignore invalid URL strings and fall back to production domain
    }
  }

  return DEFAULT_SITE_URL;
}

export const SITE_URL = getSiteUrl();

export const SITE_TITLE =
  "Ecommerce — Curated Electronics, Wearables, Furniture & Lifestyle";
export const SITE_DESCRIPTION =
  "Shop curated flagship electronics, timeless wearables, ergonomic furniture, fashion, accessories, and home decor at Ecommerce. Enjoy fast doorstep delivery and official warranty.";
export const SITE_KEYWORDS = [
  "Ecommerce",
  "online shopping India",
  "curated electronics",
  "smart wearables",
  "ergonomic furniture",
  "home decor",
  "lifestyle accessories",
  "fashion essentials",
];
export const DEFAULT_OG_ALT =
  "Ecommerce — Curated Lifestyle Store with Flagship Electronics & Modern Essentials";

const OPTIMIZABLE_IMAGE_HOSTS = new Set([
  "res.cloudinary.com",
  "images.unsplash.com",
]);

export function absoluteUrl(path = "/"): string {
  if (!path || path === "/") {
    return SITE_URL;
  }
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_URL}${normalized}`;
}

export function truncateMetaDescription(
  text: string | undefined | null,
  maxLength = 158
): string {
  if (!text) return SITE_DESCRIPTION;
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLength) return cleaned;
  const sliced = cleaned.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  const cut = lastSpace > maxLength * 0.6 ? sliced.slice(0, lastSpace) : sliced;
  return `${cut.trimEnd()}…`;
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function isOptimizableImageUrl(src?: string | null): boolean {
  if (!src) return false;
  if (src.startsWith("/")) return true;
  try {
    const url = new URL(src);
    return (
      url.protocol === "https:" && OPTIMIZABLE_IMAGE_HOSTS.has(url.hostname)
    );
  } catch {
    return false;
  }
}
