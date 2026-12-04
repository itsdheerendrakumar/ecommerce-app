import { Suspense } from "react";
import ProductDetails from "@/app/components/ProductDetails";

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-background" />}>
      <ProductDetails />
    </Suspense>
  );
}
