import { getModel } from "@/lib/league";

export const dynamic = "force-static";

// A tiny public file the alerts sender reads to know when a new week's recap pages are live. No private data.
export function GET() {
  const m = getModel();
  return Response.json({ season: m.current.year, latestWeek: m.current.latestWeek, generatedAt: m.generatedAt });
}
