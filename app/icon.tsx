import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0c1812", color: "#f3b63a", fontSize: 300, fontWeight: 800 }}>
        PF
      </div>
    ),
    size,
  );
}
