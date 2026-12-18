import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

// App icon in Bears navy and orange: a glassy navy tile, a glow in the corner and jersey sleeve stripes along the bottom.
export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", position: "relative", background: "linear-gradient(145deg, #1d46a8 0%, #123079 45%, #091a46 100%)" }}>
        <div style={{ position: "absolute", top: -120, left: -80, width: 420, height: 420, borderRadius: 420, background: "radial-gradient(circle, rgba(255,132,51,0.38), rgba(255,132,51,0))" }} />
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 230, background: "linear-gradient(180deg, rgba(255,255,255,0.1), rgba(255,255,255,0))" }} />
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center", color: "#ff8433", fontSize: 290, fontWeight: 800, letterSpacing: -8, paddingBottom: 40 }}>PF</div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 74, height: 26, background: "#ff8433" }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 28, height: 26, background: "#ff8433" }} />
      </div>
    ),
    size,
  );
}
