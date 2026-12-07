import { Suspense } from "react";
import type { Metadata } from "next";
import Shop from "@/app/components/Shop";
import {
  DEFAULT_OG_ALT,
  SITE_NAME,
  SITE_URL,
  absoluteUrl,
  serializeJsonLd,
} from "@/lib/seo";
import { getPublishedProducts } from "@/services/public-product.service";
import type { Product } from "@/store/useAppStore";

type ShopSearchParams = {
  category?: string | string[];
  search?: string | string[];
  sortBy?: string | string[];
};

function normalizeParam(value?: string | string[]): string {
  if (Array.isArray(value)) return value[0]?.trim() || "";
  return value?.trim() || "";
}

function filterAndSortProducts(
  products: Product[],
  {
    category,
    search,
    sortBy,
  }: { category: string; search: string; sortBy: string }
): Product[] {
  let result = products;

  if (category && category !== "All") {
    result = result.filter((p) => p.category === category);
  }

  if (search) {
    const q = search.toLowerCase();
    result = result.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.shortDescription || "").toLowerCase().includes(q)
    );
  }

  if (sortBy === "price-low") {
    result = [...result].sort((a, b) => a.price - b.price);
  } else if (sortBy === "price-high") {
    result = [...result].sort((a, b) => b.price - a.price);
  }

  return result;
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<ShopSearchParams>;
}): Promise<Metadata> {
  const params = await searchParams;
  const category = normalizeParam(params.category);
  const search = normalizeParam(params.search);
  const sortBy = normalizeParam(params.sortBy);

  const hasActiveCategory = Boolean(category && category !== "All");
  const hasSearch = Boolean(search);
  const hasNonDefaultSort = Boolean(sortBy && sortBy !== "featured");

  const canonicalPath = hasSearch
    ? "/shop"
    : hasActiveCategory
      ? `/shop?category=${encodeURIComponent(category)}`
      : "/shop";

  if (hasSearch) {
    const title = `Search: "${search}"`;
    const description = `Browse search results for "${search}" across curated electronics, wearables, furniture, and lifestyle essentials at ${SITE_NAME}.`;
    return {
      title,
      description,
      alternates: { canonical: canonicalPath },
      robots: { index: false, follow: true },
    };
  }

  if (hasActiveCategory) {
    const title = `${category} — Curated Collection`;
    const description = `Shop curated ${category} products at ${SITE_NAME}. Explore verified quality items, compare prices, and enjoy fast doorstep delivery.`;
    return {
      title,
      description,
      alternates: { canonical: canonicalPath },
      robots: {
        index: !hasNonDefaultSort,
        follow: true,
      },
      openGraph: {
        type: "website",
        locale: "en_IN",
        url: absoluteUrl(canonicalPath),
        siteName: SITE_NAME,
        title: `${title} | ${SITE_NAME}`,
        description,
        images: [
          {
            url: absoluteUrl("/opengraph-image"),
            width: 1200,
            height: 630,
            alt: DEFAULT_OG_ALT,
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title: `${title} | ${SITE_NAME}`,
        description,
        images: [absoluteUrl("/twitter-image")],
      },
    };
  }

  const title = "Shop Catalog";
  const description = `Browse our complete curated catalog of flagship electronics, smart wearables, ergonomic furniture, fashion, accessories, and home decor at ${SITE_NAME}.`;

  return {
    title,
    description,
    alternates: { canonical: canonicalPath },
    robots: {
      index: !hasNonDefaultSort,
      follow: true,
    },
    openGraph: {
      type: "website",
      locale: "en_IN",
      url: absoluteUrl(canonicalPath),
      siteName: SITE_NAME,
      title: `${title} | ${SITE_NAME}`,
      description,
      images: [
        {
          url: absoluteUrl("/opengraph-image"),
          width: 1200,
          height: 630,
          alt: DEFAULT_OG_ALT,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE_NAME}`,
      description,
      images: [absoluteUrl("/twitter-image")],
    },
  };
}

async function ShopDynamicContent({
  searchParams,
  allProducts,
}: {
  searchParams: Promise<ShopSearchParams>;
  allProducts: Product[];
}) {
  const params = await searchParams;
  const rawCategory = normalizeParam(params.category);
  const category = rawCategory || "All";
  const search = normalizeParam(params.search);
  const sortBy = normalizeParam(params.sortBy) || "featured";

  const filtered = filterAndSortProducts(allProducts, {
    category,
    search,
    sortBy,
  });

  const hasActiveCategory = category !== "All";
  const canonicalPath = hasActiveCategory
    ? `/shop?category=${encodeURIComponent(category)}`
    : "/shop";
  const pageTitle = hasActiveCategory
    ? `${category} Collection`
    : "Shop Catalog";

  const shopJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${absoluteUrl(canonicalPath)}#collection`,
        url: absoluteUrl(canonicalPath),
        name: `${pageTitle} | ${SITE_NAME}`,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: filtered.length,
          itemListElement: filtered.slice(0, 24).map((product, index) => ({
            "@type": "ListItem",
            position: index + 1,
            url: absoluteUrl(`/product/${product.id}`),
            name: product.name,
          })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: SITE_URL,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Shop",
            item: absoluteUrl("/shop"),
          },
          ...(hasActiveCategory
            ? [
                {
                  "@type": "ListItem",
                  position: 3,
                  name: category,
                  item: absoluteUrl(canonicalPath),
                },
              ]
            : []),
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(shopJsonLd),
        }}
      />
      <Shop
        initialProducts={allProducts}
        initialCategory={category}
        initialSearch={search}
        initialSortBy={sortBy}
      />
    </>
  );
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<ShopSearchParams>;
}) {
  let allProducts: Product[] = [];
  try {
    allProducts = await getPublishedProducts();
  } catch (error) {
    console.warn("[ShopPage] Failed to preload catalog:", error);
  }

  return (
    <Suspense fallback={<Shop initialProducts={allProducts} />}>
      <ShopDynamicContent
        searchParams={searchParams}
        allProducts={allProducts}
      />
    </Suspense>
  );
}
