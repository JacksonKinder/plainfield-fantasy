import { ImageResponse } from "next/og";
import { getModel, manager } from "@/lib/league";
import { careers } from "@/lib/stats";
import { badgesFor } from "@/lib/stories";

export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams() {
  return Object.keys(getModel().managers).map((id) => ({ id }));
}

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = decodeURIComponent((await params).id);
  const me = manager(id);
  const c = careers().find((x) => x.id === id)!;
  const badges = badgesFor(id).slice(0, 5);
  const stat = (k: string, v: string) => (
    <div style={{ display: "flex", flexDirection: "column", marginRight: 56 }}>
      <div style={{ display: "flex", fontSize: 28, color: "#b4c4f2" }}>{k}</div>
      <div style={{ display: "flex", fontSize: 72, fontWeight: 800, color: "#f6f8ff" }}>{v}</div>
    </div>
  );
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#091a46", padding: 64, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", fontSize: 30, color: "#ff8433" }}>Plainfield Fantasy</div>
        <div style={{ display: "flex", fontSize: 120, fontWeight: 800, color: me.color, marginTop: 8 }}>{me.name}</div>
        <div style={{ display: "flex", flexDirection: "row", marginTop: 30 }}>
          {stat("Titles", String(c.titles))}
          {stat("Record", `${c.wins}-${c.losses}`)}
          {stat("Playoffs", `${c.playoffs}/${c.seasons}`)}
        </div>
        <div style={{ display: "flex", flexDirection: "row", marginTop: 36 }}>
          {badges.map((b) => (
            <div key={b.title} style={{ display: "flex", fontSize: 28, color: "#ff8433", border: "2px solid #ff8433", borderRadius: 40, padding: "8px 22px", marginRight: 14 }}>
              {b.title}
            </div>
          ))}
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
