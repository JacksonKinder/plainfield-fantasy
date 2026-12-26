import { ViewTransition } from "react";
import Link from "next/link";
import { getModel, manager } from "@/lib/league";
import { careers, pair } from "@/lib/stats";
import { f1, pct, rec, signed } from "@/lib/format";
import { Avatar, Chip, Plain, Scroll, Section } from "@/components/ui";
import { hasNfl, rosterUsage } from "@/lib/nfl";
import { badgesFor } from "@/lib/stories";
import { Stats } from "@/components/Stats";
import { UsageTable } from "@/components/usage";
import { muffedCitation, muffedMeta, muffedNotes } from "@/lib/muffed";

export const dynamicParams = false;
export function generateStaticParams() {
  return Object.keys(getModel().managers).map((id) => ({ id }));
}

const finishText = (n: number | null, madePlayoffs: boolean, complete: boolean) => {
  if (!complete) return madePlayoffs ? "In the playoffs" : "Out";
  if (n === 1) return "Champion";
  if (n === 2) return "Runner-up";
  if (n) return `${n}th place`.replace("3th", "3rd");
  return madePlayoffs ? "Made playoffs" : "Missed playoffs";
};

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: manager(decodeURIComponent((await params).id)).name };
}

export default async function ManagerPage({ params }: { params: Promise<{ id: string }> }) {
  const id = decodeURIComponent((await params).id);
  const m = getModel();
  const me = manager(id);
  const c = careers().find((x) => x.id === id)!;
  const rows = m.seasons.flatMap((s) => s.teams.filter((t) => t.ownerId === id).map((t) => ({ t, s }))).reverse();
  const opponents = Object.values(m.managers)
    .filter((o) => o.id !== id)
    .map((o) => ({ o, p: pair(id, o.id) }))
    .filter((x) => x.p.w + x.p.l + x.p.t > 0)
    .sort((a, b) => b.p.w + b.p.l + b.p.t - (a.p.w + a.p.l + a.p.t));
  const badges = badgesFor(id);
  const usage = me.active && hasNfl() ? rosterUsage(id) : [];
  const allNotes = me.active ? muffedNotes(id) : [];
  const notes = allNotes.filter((p) => p.note);
  const noNote = allNotes.filter((p) => !p.note);

  return (
    <>
      <ViewTransition name={`team-${id}`} share="grow" default="none">
        <header className="flex items-center gap-4 pt-10">
          <Avatar id={id} size={72} />
          <div className="min-w-0">
            <h1 className="display break-words text-5xl sm:text-6xl">{me.name}</h1>
            <p className="mt-1 truncate text-lg text-fog">{me.active ? rows[0]?.t.teamName : `Former manager · ${rows[0]?.t.teamName}`}</p>
          </div>
        </header>
      </ViewTransition>
      {badges.length > 0 && (
        <ul aria-label="Badges" className="mt-4 flex flex-wrap gap-2">
          {badges.map((b) => (
            <li key={b.title}>
              <button type="button" data-tap data-tip={`${b.blurb} (${b.detail})`} className="rounded-full border border-chalk/25 px-3 py-1 text-sm font-semibold pointer-coarse:min-h-11">
                {b.title}
                <span className="sr-only">: {b.blurb} ({b.detail})</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Stats items={[
          ["All-time record", rec(c.wins, c.losses, c.ties)],
          ["Win rate", pct(c.winPct)],
          ["Titles", `${c.titles} (${c.runnerUps} runner-up)`],
          ["Playoff trips", `${c.playoffs} of ${c.seasons}`],
          ["Points a game", f1(c.ppg)],
          ["Best season", c.bestSeason ? `${rec(c.bestSeason.wins, c.bestSeason.losses, c.bestSeason.ties)} (${c.bestSeason.season})` : "None"],
          ["Total luck", signed(c.luck)],
          ["Seasons", String(c.seasons)],
        ]} />
      <Plain>
        <p>
          Win rate counts ties as half a win. Luck is wins gained or lost from who they happened to play, added up over every season. A big plus
          means the schedule kept helping them.
        </p>
      </Plain>

      {usage.length > 0 && (
        <Section title="Current roster, by the numbers">
          <UsageTable rows={usage} />
          <Plain>
            <p>
              <strong>Expected</strong> is the full PPR points a game a player should score from his chances. <strong>Over / under</strong>{" "}
              shows who beats that (orange, may cool off) or falls short (grey, may heat up). Targets and carries are per game over the last
              four weeks; snaps is his share of offensive plays.
            </p>
          </Plain>
        </Section>
      )}

      {notes.length > 0 && (
        <Section title="Player notes, verified">
          <ul className="divide-y divide-chalk/10 rounded-md border border-chalk/10 bg-pitch/60">
            {notes.map((p) => (
              <li key={p.name} className="px-4 py-2.5">
                <p className="font-semibold">
                  {p.name} <span className="text-sm font-normal text-fog">{p.pos} · {p.team}</span>
                </p>
                <p className="text-[0.95rem]">{p.note}</p>
              </li>
            ))}
          </ul>
          {noNote.length > 0 && <p className="mt-2 text-sm text-fog">No verified figure yet: {noNote.map((p) => p.name).join(", ")}.</p>}
          <p className="mt-2 text-xs text-fog">
            {muffedCitation(allNotes)} <a className="underline" href={muffedMeta.sourceUrl}>muffed.ai</a>
          </p>
          <Plain>
            <p>
              One checked fact per player, quoted word for word from Muffed as of {muffedMeta.asOf}. Most are from the 2025 NFL season. Muffed
              counts fantasy points in half PPR, so notes that cite fantasy points are left out: this league is full PPR.
            </p>
          </Plain>
        </Section>
      )}

      <Section title="Season by season">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Year</th>
                <th>Team name</th>
                <th className="r">Record</th>
                <th className="r">Rank</th>
                <th className="r">Points for</th>
                <th className="r">Points against</th>
                <th className="r">Luck</th>
                <th>Finish</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ t, s }) => (
                <tr key={s.year}>
                  <td className="num"><Link href={`/teams/${encodeURIComponent(id)}/${s.year}`} className="text-bulb underline">{s.year}</Link></td>
                  <td className="font-semibold">{t.teamName}</td>
                  <td className="r num">{rec(t.wins, t.losses, t.ties)}</td>
                  <td className="r num">{t.rank}</td>
                  <td className="r num">{f1(t.pf)}</td>
                  <td className="r num">{f1(t.pa)}</td>
                  <td className={`r num ${t.luck > 0.5 ? "text-win" : t.luck < -0.5 ? "text-loss" : ""}`}>{signed(t.luck)}</td>
                  <td className={t.finish === 1 ? "font-bold text-bulb" : ""}>{finishText(t.finish, t.madePlayoffs, s.complete)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>

      <Section title="Head-to-head against everyone">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Opponent</th>
                <th className="r">Record</th>
                <th className="r">Points for</th>
                <th className="r">Points against</th>
                <th className="r">Avg margin</th>
              </tr>
            </thead>
            <tbody>
              {opponents.map(({ o, p }) => {
                const g = p.w + p.l + p.t;
                const margin = (p.pf - p.pa) / g;
                return (
                  <tr key={o.id}>
                    <td>
                      <Chip id={o.id} />
                    </td>
                    <td className={`r num ${p.w > p.l ? "text-win" : p.w < p.l ? "text-loss" : ""}`}>{rec(p.w, p.l, p.t)}</td>
                    <td className="r num">{f1(p.pf)}</td>
                    <td className="r num">{f1(p.pa)}</td>
                    <td className="r num">{signed(margin)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Scroll>
        <Plain>
          <p>
            Real head-to-head games only (regular season and playoffs, not the median game). Green means {me.name} leads the series; average
            margin is points a game.
          </p>
        </Plain>
      </Section>
      <p className="mt-8 text-sm text-fog">
        More on the <a className="text-bulb underline" href="/records">record book</a>. <a className="text-bulb underline" href={`/og/manager/${encodeURIComponent(id)}`}>Share card</a> · <a className="text-bulb underline" href="/wrapped">Wrapped</a>.
      </p>
    </>
  );
}
