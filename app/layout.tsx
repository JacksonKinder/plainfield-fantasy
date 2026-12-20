import type { Metadata, Viewport } from "next";
import { ViewTransition } from "react";
import Link from "next/link";
import Script from "next/script";
import "@fontsource-variable/big-shoulders-display";
import "@fontsource-variable/hanken-grotesk";
import "./globals.css";
import { getModel } from "@/lib/league";
import { siteGroups } from "@/lib/sitemap";
import { CommandPalette } from "@/components/CommandPalette";
import { Deco } from "@/components/Deco";
import { MoreMenu } from "@/components/MoreMenu";
import { Motion } from "@/components/Motion";
import { MyTeamChip } from "@/components/MyTeamChip";
import { PaperToggle } from "@/components/PaperToggle";
import { MyTeamStyle } from "@/components/MyTeamStyle";
import { NavLinks } from "@/components/NavLinks";
import { Freshness } from "@/components/Freshness";
import { LiveTitle } from "@/components/LiveTitle";
import { ErrorReporter } from "@/components/ErrorReporter";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

export const metadata: Metadata = {
  title: { default: "Plainfield Fantasy", template: "%s | Plainfield Fantasy" },
  description: "The home of Plainfield Fantasy: standings, history, records, rivalries and analytics.",
  robots: { index: false, follow: false }, // a private league site: keep it out of search engines
};

export const viewport: Viewport = { themeColor: "#091a46" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const m = getModel();
  const y = m.current.year;
  const nav: [string, string][] = [
    ["Standings", `/standings/${y}`],
    ["Teams", "/teams"],
    ["Rosters", "/rosters/history"],
    ["History", "/history"],
    ["Analytics", "/analytics"],
    ["Tools", "/tools"],
    ["Live", "/live"],
  ];
  const rosters = Object.fromEntries(m.current.teams.map((t) => [t.ownerId, t.rosterId]));
  const opponents: Record<number, number> = {};
  for (const g of [...m.games, ...m.liveGames]) if (g.season === y && g.week === m.current.latestWeek) (opponents[g.a.rosterId] = g.b.rosterId), (opponents[g.b.rosterId] = g.a.rosterId);
  // The menu shows each section's first list (its most useful pages); the section page has the rest.
  const groups = siteGroups(y).map((g) => ({
    title: g.title,
    href: g.href === "/" ? "/explore#week" : g.href,
    total: g.links.length,
    links: (g.sections[0]?.links ?? []).slice(0, 7).map((l) => [l.label, l.href] as [string, string]),
  }));
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Script id="pf-paper" strategy="beforeInteractive">{"try{if(localStorage.getItem('pf-paper')==='1')document.documentElement.dataset.paper='1'}catch(e){}"}</Script>
        <Deco />
        <Motion />
        <MyTeamStyle />
        <LiveTitle league={m.current.leagueId} week={m.current.latestWeek} rosters={rosters} opponents={opponents} />
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[70] focus:rounded focus:bg-bulb focus:px-3 focus:py-2 focus:text-turf">
          Skip to content
        </a>
        <header className="glass-bar sticky top-0 z-20 border-b border-chalk/10">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
            <Link href="/" className="display wordmark order-1 shrink-0 text-2xl text-bulb pointer-coarse:py-2">
              Plainfield Fantasy
            </Link>
            <NavLinks links={nav} />
            <div className="order-2 ml-auto flex items-center gap-2 xl:order-3">
              <MyTeamChip teams={Object.values(m.managers).filter((x) => x.active).map((x) => ({ id: x.id, name: x.name, avatar: x.avatar }))} />
              <MoreMenu groups={groups} />
              <PaperToggle />
              <CommandPalette />
            </div>
          </div>
        </header>
        <main id="main" className="mx-auto max-w-6xl px-4 pb-24">
          <ViewTransition default="page-fade">{children}</ViewTransition>
        </main>
        <div className="sleeve" aria-hidden="true" />
        <footer className="mx-auto max-w-6xl px-4 pb-10 text-sm text-fog">
          League data from Sleeper, NFL data from nflverse, ADP from Fantasy Football Calculator, verified player notes from Muffed (muffed.ai).{" "}
          <Freshness at={m.generatedAt} />{" "}
          <a className="underline pointer-coarse:inline-block pointer-coarse:py-2.5" href="/calendar.ics">Calendar</a> · <a className="underline pointer-coarse:inline-block pointer-coarse:py-2.5" href="/exports">Downloads</a> · <Link className="underline pointer-coarse:inline-block pointer-coarse:py-2.5" href="/install">Get the app</Link>
        </footer>
        <ErrorReporter />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
