import { DEFAULT_OG_ALT } from "@/lib/seo";
import { createBrandOgImage, OG_IMAGE_SIZE } from "@/lib/og-image";

export const alt = DEFAULT_OG_ALT;
export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return createBrandOgImage();
}
