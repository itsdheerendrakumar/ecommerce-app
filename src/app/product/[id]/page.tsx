import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductDetails from "@/app/components/ProductDetails";
import {
  SITE_NAME,
  SITE_URL,
  absoluteUrl,
  serializeJsonLd,
  truncateMetaDescription,
} from "@/lib/seo";
import {
  getPublishedProductById,
  getPublishedProductIds,
  getRelatedPublishedProducts,
} from "@/services/public-product.service";

export const ensureStatic = "navigation";

export async function generateStaticParams() {
  try {
    const ids = await getPublishedProductIds();
    if (ids.length > 0) {
      return ids.map((id) => ({ id }));
    }
  } catch (error) {
    console.warn("[ProductPage] Failed to load product IDs for static params:", error);
  }
  return [{ id: "__placeholder__" }];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = await getPublishedProductById(id);

  if (!product) {
    return {
      title: "Product Not Found",
      description: `The requested product is unavailable or has been removed from ${SITE_NAME}.`,
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const title = `${product.name} — ${product.category}`;
  const description = truncateMetaDescription(
    product.shortDescription || product.description
  );
  const canonicalPath = `/product/${product.id}`;
  const canonicalUrl = absoluteUrl(canonicalPath);
  const ogImages =
    product.images && product.images.length > 0
      ? product.images.slice(0, 4).map((url) => ({
          url,
          width: 1200,
          height: 1200,
          alt: product.name,
        }))
      : [
          {
            url: absoluteUrl("/opengraph-image"),
            width: 1200,
            height: 630,
            alt: product.name,
          },
        ];

  return {
    title,
    description,
    keywords: [
      product.name,
      product.category,
      ...(product.features || []).slice(0, 5),
      SITE_NAME,
    ],
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: "website",
      locale: "en_IN",
      url: canonicalUrl,
      siteName: SITE_NAME,
      title: `${product.name} | ${SITE_NAME}`,
      description,
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.name} | ${SITE_NAME}`,
      description,
      images: [ogImages[0].url],
    },
    other: {
      "product:price:amount": String(product.price),
      "product:price:currency": "INR",
      "product:availability": product.stock > 0 ? "in stock" : "out of stock",
      "product:category": product.category,
    },
  };
}

async function ProductPageContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await getPublishedProductById(id);

  if (!product) {
    notFound();
  }

  const relatedProducts = await getRelatedPublishedProducts(
    product.category,
    product.id,
    4
  );

  const productUrl = absoluteUrl(`/product/${product.id}`);
  const categoryUrl = absoluteUrl(
    `/shop?category=${encodeURIComponent(product.category)}`
  );

  const productJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        "@id": `${productUrl}#product`,
        name: product.name,
        description: product.description,
        image:
          product.images && product.images.length > 0
            ? product.images
            : [absoluteUrl("/opengraph-image")],
        sku: product.id,
        category: product.category,
        brand: {
          "@type": "Brand",
          name: SITE_NAME,
        },
        offers: {
          "@type": "Offer",
          url: productUrl,
          priceCurrency: "INR",
          price: product.price,
          availability:
            product.stock > 0
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
          itemCondition: "https://schema.org/NewCondition",
          seller: {
            "@type": "Organization",
            name: SITE_NAME,
            url: SITE_URL,
          },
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
          {
            "@type": "ListItem",
            position: 3,
            name: product.category,
            item: categoryUrl,
          },
          {
            "@type": "ListItem",
            position: 4,
            name: product.name,
            item: productUrl,
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(productJsonLd),
        }}
      />
      <ProductDetails
        initialProduct={product}
        relatedProducts={relatedProducts}
      />
    </>
  );
}

export default function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-background" />}>
      <ProductPageContent params={params} />
    </Suspense>
  );
}
