import Link from "next/link";
import { getModel, manager } from "@/lib/league";
import { careers } from "@/lib/stats";
import { f1, pct, rec } from "@/lib/format";
import { Chip, Plain, PageTitle, Section } from "@/components/ui";
import { Helmet3D } from "@/components/Helmet";

export const metadata = { title: "Teams and managers" };

export default function Teams() {
  const m = getModel();
  const all = careers();
  const current = all.filter((c) => manager(c.id).active);
  const former = all.filter((c) => !manager(c.id).active);
  const card = (c: (typeof all)[number]) => {
    const t = m.current.teams.find((x) => x.ownerId === c.id);
    return (
      <li key={c.id}>
        <Link
          href={`/teams/${encodeURIComponent(c.id)}`}
          className="relative block rounded-lg border border-chalk/10 bg-pitch p-4 transition-colors hover:border-bulb/60 hover:bg-sideline"
          style={{ borderTop: `4px solid ${manager(c.id).color}` }}
        >
          <Helmet3D color={manager(c.id).color} className="absolute right-3 top-3" />
          <p className="text-lg font-semibold">
            <Chip id={c.id} link={false} />
          </p>
          {t && <p className="mt-1 truncate text-fog">{t.teamName}</p>}
          <p className="num mt-3 text-sm text-fog">
            {rec(c.wins, c.losses, c.ties)} all time · {pct(c.winPct)}
          </p>
          <p className="num text-sm text-fog">
            {c.titles} {c.titles === 1 ? "title" : "titles"} · {c.playoffs} playoff trips · {f1(c.pf / Math.max(1, c.seasons))} points a year
          </p>
        </Link>
      </li>
    );
  };
  return (
    <>
      <PageTitle title="Teams and managers" sub="Everyone who has played in the league." />
      <Plain>
        <p>
          Each card is one manager. Open a card to see their season-by-season results, every team name they have used, and their record against
          every other manager. Numbers cover every season on Sleeper.
        </p>
      </Plain>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{current.map(card)}</ul>
      {former.length > 0 && (
        <Section title="Former managers">
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{former.map(card)}</ul>
        </Section>
      )}
    </>
  );
}
