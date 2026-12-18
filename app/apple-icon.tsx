import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", position: "relative", background: "linear-gradient(145deg, #1d46a8 0%, #123079 45%, #091a46 100%)" }}>
        <div style={{ position: "absolute", top: -42, left: -28, width: 148, height: 148, borderRadius: 148, background: "radial-gradient(circle, rgba(255,132,51,0.38), rgba(255,132,51,0))" }} />
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 80, background: "linear-gradient(180deg, rgba(255,255,255,0.1), rgba(255,255,255,0))" }} />
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center", color: "#ff8433", fontSize: 102, fontWeight: 800, letterSpacing: -3, paddingBottom: 14 }}>PF</div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 26, height: 9, background: "#ff8433" }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 10, height: 9, background: "#ff8433" }} />
      </div>
    ),
    size,
  );
}
