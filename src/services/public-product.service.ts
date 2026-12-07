import "server-only";
import mongoose from "mongoose";
import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { connectDb } from "@/lib/db";
import Product, { IProductImage } from "@/models/product.model";
import type { Product as StoreProduct } from "@/store/useAppStore";

interface LeanProductDoc {
  _id: mongoose.Types.ObjectId | string;
  name: string;
  shortDescription?: string;
  description: string;
  price: number;
  originalPrice?: number;
  category: string;
  stock: number;
  features?: string[];
  images?: IProductImage[];
  status: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

function serializePublicProduct(doc: LeanProductDoc): StoreProduct {
  const sortedRawImages = (doc.images || [])
    .slice()
    .sort((a, b) => {
      if (a.isPrimary && !b.isPrimary) return -1;
      if (!a.isPrimary && b.isPrimary) return 1;
      return (a.position || 0) - (b.position || 0);
    })
    .map((img) => ({
      publicId: img.publicId,
      secureUrl: img.secureUrl,
      isPrimary: Boolean(img.isPrimary),
      position: Number(img.position || 0),
    }));

  const id = doc._id.toString();

  return {
    _id: id,
    id,
    name: doc.name,
    shortDescription: doc.shortDescription || doc.description.slice(0, 120),
    description: doc.description,
    price: Number(doc.price),
    originalPrice:
      typeof doc.originalPrice === "number" ? doc.originalPrice : undefined,
    category: doc.category,
    stock: Number(doc.stock),
    features: Array.isArray(doc.features) ? doc.features : [],
    images: sortedRawImages.map((img) => img.secureUrl),
    rawImages: sortedRawImages,
    rating: 0,
    reviews: [],
    status: doc.status,
    createdAt:
      doc.createdAt instanceof Date
        ? doc.createdAt.toISOString()
        : doc.createdAt || undefined,
    updatedAt:
      doc.updatedAt instanceof Date
        ? doc.updatedAt.toISOString()
        : doc.updatedAt || undefined,
  };
}

export async function getPublishedProducts(): Promise<StoreProduct[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products");

  await connectDb();
  const docs = await Product.find({ status: "published" })
    .sort({ createdAt: -1 })
    .lean<LeanProductDoc[]>();

  return docs.map(serializePublicProduct);
}

export async function getFeaturedProducts(limit = 4): Promise<StoreProduct[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products");

  await connectDb();
  const docs = await Product.find({ status: "published" })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean<LeanProductDoc[]>();

  return docs.map(serializePublicProduct);
}

export async function getPublishedProductById(
  id: string
): Promise<StoreProduct | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("products", `product-${id}`);

  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return null;
  }

  await connectDb();
  const doc = await Product.findOne({
    _id: id,
    status: "published",
  }).lean<LeanProductDoc | null>();

  if (!doc) {
    return null;
  }

  return serializePublicProduct(doc);
}

export async function getPublishedProductIds(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products");

  await connectDb();
  const docs = await Product.find({ status: "published" })
    .select({ _id: 1 })
    .sort({ createdAt: -1 })
    .lean<Array<{ _id: mongoose.Types.ObjectId }>>();

  return docs.map((doc) => doc._id.toString());
}

export async function getRelatedPublishedProducts(
  category: string,
  excludeId: string,
  limit = 4
): Promise<StoreProduct[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products");

  await connectDb();
  const filter: Record<string, unknown> = {
    status: "published",
    category,
  };
  if (mongoose.Types.ObjectId.isValid(excludeId)) {
    filter._id = { $ne: new mongoose.Types.ObjectId(excludeId) };
  }

  const docs = await Product.find(filter)
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean<LeanProductDoc[]>();

  return docs.map(serializePublicProduct);
}

export async function getPublishedCategories(): Promise<
  Array<{ name: string; count: number }>
> {
  "use cache";
  cacheLife("hours");
  cacheTag("products");

  await connectDb();
  const rows = await Product.aggregate<{ _id: string; count: number }>([
    { $match: { status: "published" } },
    { $group: { _id: "$category", count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
  ]);

  return rows
    .filter((row) => Boolean(row._id))
    .map((row) => ({ name: row._id, count: row.count }));
}

export function revalidatePublicCatalog(productIds?: string[]): void {
  try {
    revalidateTag("products", "max");
    if (productIds) {
      for (const id of productIds) {
        if (id) {
          revalidateTag(`product-${id}`, "max");
        }
      }
    }
  } catch {
    // No-op when invoked outside a Next.js request/cache context
  }
}
