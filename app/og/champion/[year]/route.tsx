import { ImageResponse } from "next/og";
import { getModel, manager, teamIn } from "@/lib/league";

export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.filter((s) => s.complete && s.champion).map((s) => ({ year: String(s.year) }));
}

export async function GET(_: Request, { params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  const s = getModel().seasons.find((x) => x.year === year)!;
  const id = s.champion!;
  const t = teamIn(year, id)!;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", background: "#0c1812", padding: 72, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", fontSize: 36, color: "#f3b63a" }}>{year} Plainfield Fantasy champion</div>
        <div style={{ display: "flex", fontSize: 128, fontWeight: 800, color: "#ece8da", marginTop: 12 }}>{t.teamName}</div>
        <div style={{ display: "flex", fontSize: 48, color: manager(id).color, marginTop: 10 }}>{manager(id).name}</div>
        <div style={{ display: "flex", fontSize: 34, color: "#9db0a3", marginTop: 24 }}>{`${t.wins}-${t.losses} · ${t.pf.toFixed(1)} points`}</div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
