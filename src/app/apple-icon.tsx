import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #0b383e 0%, #081b35 100%)",
          borderRadius: 38,
          color: "#ffffff",
          fontSize: 102,
          fontWeight: 800,
          fontFamily: "system-ui, sans-serif",
          letterSpacing: -4,
        }}
      >
        E
        <span style={{ color: "#8bd2ea" }}>.</span>
      </div>
    ),
    { ...size }
  );
}
