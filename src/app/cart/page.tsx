import type { Metadata } from "next";
import Cart from "@/app/components/Cart";

export const metadata: Metadata = {
  title: "Shopping Cart",
  description:
    "Review your selected items and proceed to secure checkout at Ecommerce.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function Page() {
  return <Cart />;
}
