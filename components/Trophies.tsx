import Link from "next/link";
import { getModel, manager } from "@/lib/league";
import { trophyCase, trophyOf, type Trophy } from "@/lib/fun";
import { Chip, Plain, Section } from "@/components/ui";

const href = (t: Trophy) => {
  const order = Object.keys(getModel().managers);
  return order.indexOf(t.a) < order.indexOf(t.b) ? `/rivalries/${t.a}/${t.b}` : `/rivalries/${t.b}/${t.a}`;
};

function Held({ t }: { t: Trophy }) {
  if (!t.holder) return <span className="text-fog">Nobody has won it yet.</span>;
  return (
    <span className="text-fog">
      Held by <Chip id={t.holder} link={false} /> since {t.since!.season} week {t.since!.week}
      {t.streak > 1 ? `, ${t.streak} wins in a row` : ""}.
    </span>
  );
}

function Card({ t }: { t: Trophy }) {
  return (
    <li>
      <Link href={href(t)} className="block h-full rounded-lg border border-chalk/10 bg-pitch p-4 transition-colors hover:border-bulb/60">
        <p className="display text-2xl text-bulb">🏆 {t.name}</p>
        <p className="mt-1 text-sm">
          <span className="font-semibold">{manager(t.a).name}</span> <span className="text-fog">vs</span> <span className="font-semibold">{manager(t.b).name}</span>
        </p>
        <p className="mt-2 text-sm">
          <Held t={t} />
        </p>
        <p className="mt-1 text-xs text-fog">
          Changed hands {t.changes} {t.changes === 1 ? "time" : "times"} in {t.games} games.
          {t.longest && t.longest.games > 1 ? ` Longest reign: ${manager(t.longest.id).name}, ${t.longest.games} straight.` : ""}
        </p>
      </Link>
    </li>
  );
}

/** Every pair of managers plays for a trophy with a silly name. Win the game, take the trophy. */
export function TrophyCase() {
  const all = trophyCase();
  const top = all.slice(0, 9);
  const rest = all.slice(9);
  return (
    <Section title="Rivalry trophies">
      <Plain title="How it works">
        <p>
          Every pair of managers plays for its own trophy. Whoever wins their game takes it, and keeps it until the other side wins. A tie leaves it
          where it is. The names are handed out automatically and never change. Shown first: the trophies that have changed hands the most.
        </p>
      </Plain>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{top.map((t) => <Card key={`${t.a}|${t.b}`} t={t} />)}</ul>
      {rest.length > 0 && (
        <details className="mt-4">
          <summary className="cursor-pointer font-semibold text-bulb pointer-coarse:py-2">All {all.length} trophies</summary>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{rest.map((t) => <Card key={`${t.a}|${t.b}`} t={t} />)}</ul>
        </details>
      )}
    </Section>
  );
}

/** The trophy for one rivalry, shown on that rivalry's page. */
export function TrophyBanner({ a, b }: { a: string; b: string }) {
  const t = trophyOf(a, b);
  if (!t) return null;
  return (
    <div className="mt-6 rounded-lg border border-bulb/40 bg-pitch p-5 text-center">
      <p className="display text-3xl text-bulb">🏆 {t.name}</p>
      <p className="mt-1">
        <Held t={t} />
      </p>
      <p className="mt-1 text-sm text-fog">
        It has changed hands {t.changes} {t.changes === 1 ? "time" : "times"} in {t.games} games.
        {t.longest && t.longest.games > 1 ? ` Longest reign: ${manager(t.longest.id).name}, ${t.longest.games} games in a row.` : ""}
      </p>
    </div>
  );
}
