import { ImageResponse } from "next/og";

export const OG_IMAGE_SIZE = {
  width: 1200,
  height: 630,
};

export function createBrandOgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background:
            "linear-gradient(135deg, #081b35 0%, #082d32 55%, #051e22 100%)",
          color: "#ffffff",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: 16,
                background: "#0b383e",
                border: "2px solid rgba(139, 210, 234, 0.35)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 34,
                fontWeight: 800,
                color: "#ffffff",
              }}
            >
              E
            </div>
            <div style={{ fontSize: 34, fontWeight: 800, display: "flex" }}>
              Ecommerce<span style={{ color: "#8bd2ea" }}>.</span>
            </div>
          </div>

          <div
            style={{
              padding: "10px 22px",
              borderRadius: 999,
              background: "rgba(139, 210, 234, 0.14)",
              border: "1px solid rgba(139, 210, 234, 0.35)",
              color: "#8bd2ea",
              fontSize: 20,
              fontWeight: 700,
            }}
          >
            ecommerce.dheerendrakumar.in
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 20,
            maxWidth: 920,
          }}
        >
          <div
            style={{
              fontSize: 72,
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: -2,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <span>Elevate Your</span>
            <span style={{ color: "#8bd2ea" }}>Modern Lifestyle.</span>
          </div>
          <div
            style={{
              fontSize: 28,
              lineHeight: 1.4,
              color: "rgba(255, 255, 255, 0.82)",
              fontWeight: 500,
            }}
          >
            Curated flagship electronics, timeless wearables, ergonomic
            furniture, fashion, and home essentials.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 28,
            borderTop: "1px solid rgba(255, 255, 255, 0.16)",
            paddingTop: 24,
            fontSize: 20,
            color: "rgba(255, 255, 255, 0.8)",
            fontWeight: 600,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#00b67a" }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#00b67a">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
            <span>Certified Quality</span>
          </div>
          <span>|</span>
          <span>Swift Doorstep Delivery</span>
          <span>|</span>
          <span>Official Warranty</span>
        </div>
      </div>
    ),
    { ...OG_IMAGE_SIZE }
  );
}
