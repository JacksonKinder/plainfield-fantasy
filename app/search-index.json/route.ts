import { getModel } from "@/lib/league";
import { playerIndex } from "@/lib/lists";
import { siteGroups } from "@/lib/sitemap";

export const dynamic = "force-static";

// Loaded the first time someone opens search, so it does not weigh down every page.
export function GET() {
  const m = getModel();
  const y = m.current.year;
  const pages: [string, string][] = [
    ["Standings", `/standings/${y}`], ["Teams", "/teams"], ["History", "/history"], ["Analytics", "/analytics"], ["Tools", "/tools"],
    ["Recaps", `/recaps/${y}`], ["Live scores", "/live"], ["Playoff scenarios", "/title-odds/scenarios"], ["What-if scoring", "/tools/scoring"], ["Compare managers", "/rivalry-center/compare"],
    ...siteGroups(y).flatMap((g) => g.links.map((l) => [l.label, l.href] as [string, string])),
  ];
  const all = [
    ...pages.map(([label, href]) => ({ label, hint: "Page", href })),
    ...Object.values(m.managers).map((x) => ({ label: x.name, hint: "Manager", href: `/teams/${encodeURIComponent(x.id)}` })),
    ...Object.values(m.managers).map((x) => ({ label: `${x.name} card`, hint: "Card", href: `/cards/${encodeURIComponent(x.id)}` })),
    ...Object.values(m.managers).map((x) => ({ label: `${x.name} lore`, hint: "Lore", href: `/lore/${encodeURIComponent(x.id)}` })),
    ...m.seasons.map((s) => ({ label: `${s.year} keepsake book`, hint: "Season", href: `/keepsake/${s.year}` })),
    ...m.seasons.map((s) => ({ label: `${s.year} yearbook`, hint: "Season", href: `/yearbook/${s.year}` })),
    ...[...playerIndex().values()].filter((p) => p.weeksRostered > 0).sort((a, b) => b.startedPts - a.startedPts).slice(0, 400).map((p) => ({ label: p.name, hint: `Player · ${p.pos}`, href: `/players/${p.pid}` })),
  ];
  // The short list above repeats some sitemap pages, so each name and address pair is kept once.
  return Response.json([...new Map(all.map((i) => [`${i.label} ${i.href}`, i])).values()]);
}
