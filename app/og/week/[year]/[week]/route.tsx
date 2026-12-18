import { ImageResponse } from "next/og";
import { weeklyStories } from "@/lib/stories";
import { getModel, manager } from "@/lib/league";

export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.flatMap((s) => weeklyStories(s.year).map((w) => ({ year: String(s.year), week: String(w.week) })));
}

export async function GET(_: Request, { params }: { params: Promise<{ year: string; week: string }> }) {
  const { year, week } = await params;
  const w = weeklyStories(Number(year)).find((x) => x.week === Number(week))!;
  const award = (t: string) => w.awards.find((a) => a.title === t);
  const top = award("Team of the week"), star = award("Player of the week"), beat = award("Bad beat");
  const row = (label: string, a?: { who: string; text: string }) =>
    a ? (
      <div style={{ display: "flex", flexDirection: "column", marginTop: 26 }}>
        <div style={{ display: "flex", fontSize: 26, color: "#b4c4f2" }}>{label}</div>
        <div style={{ display: "flex", fontSize: 40, color: "#f6f8ff" }}>{manager(a.who).name}</div>
        <div style={{ display: "flex", fontSize: 28, color: "#ff8433" }}>{a.text}</div>
      </div>
    ) : null;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#091a46", padding: 64, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", fontSize: 30, color: "#ff8433" }}>Plainfield Fantasy · {year}</div>
        <div style={{ display: "flex", fontSize: 110, fontWeight: 800, color: "#f6f8ff", marginTop: 6 }}>Week {week} recap</div>
        <div style={{ display: "flex", flexDirection: "row", gap: 60 }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>{row("Team of the week", top)}{row("Player of the week", star)}</div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>{row("Bad beat", beat)}</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
