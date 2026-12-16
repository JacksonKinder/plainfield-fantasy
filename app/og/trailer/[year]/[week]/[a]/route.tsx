import { ImageResponse } from "next/og";
import { trailerGames, trailerWeeks } from "@/lib/awards";

export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams() {
  return trailerWeeks().flatMap((w) => trailerGames(w.year, w.week).map((g) => ({ year: String(w.year), week: String(w.week), a: g.a.id })));
}

export async function GET(_: Request, { params }: { params: Promise<{ year: string; week: string; a: string }> }) {
  const p = await params;
  const g = trailerGames(Number(p.year), Number(p.week)).find((x) => x.a.id === decodeURIComponent(p.a))!;
  const pct = (n: number | null) => (n == null ? "n/a" : `${Math.round(n * 100)}%`);
  const side = (s: typeof g.a) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 1 }}>
      <div style={{ display: "flex", fontSize: 64, fontWeight: 800, color: s.color }}>{s.name}</div>
      <div style={{ display: "flex", fontSize: 28, color: "#9db0a3", marginTop: 4 }}>{`${s.seriesWins} all-time wins`}</div>
      <div style={{ display: "flex", fontSize: 28, color: "#9db0a3" }}>{`Win chance ${pct(s.winChance)}`}</div>
      {g.played && s.score != null ? <div style={{ display: "flex", fontSize: 72, fontWeight: 800, color: "#ece8da", marginTop: 10 }}>{s.score.toFixed(2)}</div> : null}
    </div>
  );
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0c1812", padding: 56, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", fontSize: 28, color: "#f3b63a" }}>{`Plainfield Fantasy · ${g.year} week ${g.week} · ${g.label}`}</div>
        <div style={{ display: "flex", fontSize: 54, fontWeight: 800, color: "#ece8da" }}>{g.tagline}</div>
        <div style={{ display: "flex", flexDirection: "row", alignItems: "center" }}>
          {side(g.a)}
          <div style={{ display: "flex", fontSize: 44, color: "#9db0a3" }}>vs</div>
          {side(g.b)}
        </div>
        <div style={{ display: "flex", fontSize: 30, color: "#f3b63a" }}>{g.played ? "Final" : "Coming this week"}</div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
