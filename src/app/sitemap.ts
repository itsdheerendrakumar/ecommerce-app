import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";
import {
  getPublishedCategories,
  getPublishedProducts,
} from "@/services/public-product.service";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let products: Awaited<ReturnType<typeof getPublishedProducts>> = [];
  let categories: Awaited<ReturnType<typeof getPublishedCategories>> = [];

  try {
    [products, categories] = await Promise.all([
      getPublishedProducts(),
      getPublishedCategories(),
    ]);
  } catch (error) {
    console.warn("[sitemap] Unable to fetch products from database:", error);
  }

  const latestTimestamp = products.reduce<string | undefined>((latest, p) => {
    const candidate = p.updatedAt || p.createdAt;
    if (!candidate) return latest;
    if (!latest) return candidate;
    return candidate > latest ? candidate : latest;
  }, undefined);

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: absoluteUrl("/"),
      ...(latestTimestamp ? { lastModified: latestTimestamp } : {}),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: absoluteUrl("/shop"),
      ...(latestTimestamp ? { lastModified: latestTimestamp } : {}),
      changeFrequency: "daily",
      priority: 0.9,
    },
  ];

  const categoryEntries: MetadataRoute.Sitemap = categories.map((cat) => ({
    url: absoluteUrl(`/shop?category=${encodeURIComponent(cat.name)}`),
    ...(latestTimestamp ? { lastModified: latestTimestamp } : {}),
    changeFrequency: "daily",
    priority: 0.85,
  }));

  const productEntries: MetadataRoute.Sitemap = products.map((product) => {
    const validImages = (product.images || []).filter((img) =>
      img.startsWith("https://")
    );
    return {
      url: absoluteUrl(`/product/${product.id}`),
      lastModified: product.updatedAt || product.createdAt,
      changeFrequency: "weekly",
      priority: 0.8,
      ...(validImages.length > 0 ? { images: validImages } : {}),
    };
  });

  return [...staticEntries, ...categoryEntries, ...productEntries];
}
