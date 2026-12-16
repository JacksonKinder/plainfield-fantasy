import { ImageResponse } from "next/og";
import { cardOf, identityIds, RARITY_STYLE } from "@/lib/identity";

export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams() {
  return identityIds().map((id) => ({ id }));
}

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = decodeURIComponent((await params).id);
  const c = cardOf(id);
  const r = RARITY_STYLE[c.rarity];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#0c1812", padding: 24, fontFamily: "sans-serif" }}>
        <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", border: `8px solid ${r.hex}`, borderRadius: 36, padding: 36, background: "#12241b" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, color: "#9db0a3" }}>
            <div style={{ display: "flex" }}>Plainfield Fantasy</div>
            <div style={{ display: "flex", color: r.hex, fontWeight: 800 }}>{r.label}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{ display: "flex", width: 200, height: 200, borderRadius: 100, background: c.color, alignItems: "center", justifyContent: "center", fontSize: 80, fontWeight: 800, color: "#0c1812" }}>
              {c.name.slice(0, 2).toUpperCase()}
            </div>
            <div style={{ display: "flex", fontSize: 72, fontWeight: 800, color: c.color, marginTop: 28, textAlign: "center" }}>{c.name}</div>
            <div style={{ display: "flex", fontSize: 30, color: "#9db0a3", marginTop: 8, textAlign: "center" }}>{c.teamName}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{ display: "flex", fontSize: 32, color: "#f3b63a", border: "3px solid #f3b63a", borderRadius: 40, padding: "8px 28px" }}>{c.archetype}</div>
            <div style={{ display: "flex", fontSize: 24, color: "#9db0a3", marginTop: 16 }}>{c.rank ? `All time rank ${c.rank}` : "Unranked"}</div>
          </div>
        </div>
      </div>
    ),
    { width: 600, height: 840 },
  );
}
