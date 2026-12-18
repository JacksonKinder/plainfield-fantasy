import Link from "next/link";
import { getModel, manager } from "@/lib/league";
import { careers, pair } from "@/lib/stats";
import { f1, pct, rec, signed } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section } from "@/components/ui";
import { hasNfl, rosterUsage } from "@/lib/nfl";
import { badgesFor } from "@/lib/stories";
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
  // Every name this team has gone by, oldest first; seasons in a row under the same name are joined.
  const nameRuns = [...rows].reverse().reduce<{ name: string; from: number; to: number }[]>((acc, { t, s }) => {
    const last = acc.at(-1);
    if (last && last.name === t.teamName) last.to = s.year;
    else acc.push({ name: t.teamName, from: s.year, to: s.year });
    return acc;
  }, []);
  const usage = me.active && hasNfl() ? rosterUsage(id) : [];
  const notes = me.active ? muffedNotes(id) : [];

  return (
    <>
      <PageTitle title={me.name} sub={me.active ? "Current manager" : "Former manager"} />
      <Section title={nameRuns.length > 1 ? "Team names through the years" : "Team name"}>
        <ol className="flex flex-wrap gap-2">
          {nameRuns.map((n, k) => (
            <li key={n.from} className={`rounded-full border px-3 py-1 text-sm ${k === nameRuns.length - 1 ? "border-bulb/60 text-chalk" : "border-chalk/15 text-fog"}`}>
              <span className="font-semibold">{n.name}</span> <span className="num text-xs">{n.from === n.to ? n.from : `${n.from} to ${n.to}`}</span>
            </li>
          ))}
        </ol>
      </Section>
      <p className="mt-2 text-lg" style={{ color: me.color }}>
        <Chip id={id} link={false} />
      </p>

      {badges.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-2">
          {badges.map((b) => (
            <li key={b.title} title={`${b.blurb} (${b.detail})`} className="rounded-full border border-bulb/50 bg-pitch px-3 py-1 text-sm font-semibold text-bulb">
              {b.title}
            </li>
          ))}
        </ul>
      )}

      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["All-time record", rec(c.wins, c.losses, c.ties)],
          ["Win rate", pct(c.winPct)],
          ["Titles", `${c.titles} (${c.runnerUps} runner-up)`],
          ["Playoff trips", `${c.playoffs} of ${c.seasons}`],
          ["Points a game", f1(c.ppg)],
          ["Best season", c.bestSeason ? `${rec(c.bestSeason.wins, c.bestSeason.losses, c.bestSeason.ties)} (${c.bestSeason.season})` : "None"],
          ["Total luck", signed(c.luck)],
          ["Seasons", String(c.seasons)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-md border border-chalk/10 bg-pitch p-3">
            <dt className="text-sm text-fog">{k}</dt>
            <dd className="display num mt-1 text-3xl">{v}</dd>
          </div>
        ))}
      </dl>
      <Plain>
        <p>
          This is {me.name}&apos;s career card. Win rate is wins divided by games played. Luck adds up every season&apos;s luck score: wins gained
          or lost purely from who they happened to play. A big plus means the schedule kept helping them.
        </p>
      </Plain>

      {usage.length > 0 && (
        <Section title="Current roster, by the numbers">
          <UsageTable rows={usage} />
          <Plain>
            <p>
              This is {me.name}&apos;s roster with real NFL usage behind it. <strong>Expected</strong> is how many points a game a player should
              score from his chances, and <strong>over / under</strong> shows who is outscoring (orange) or underscoring that. Orange players may
              cool off, so they are sell-high. Grey players may heat up. <strong>Targets</strong> and <strong>carries</strong> are per game over
              the last four weeks, and <strong>snaps</strong> is the share of offensive plays he is on the field for. Kickers and defenses are not
              shown. See the Regression radar page for how it works.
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
                <p className={p.note ? "text-[0.95rem]" : "text-sm text-fog"}>{p.note ?? "No verified figure on file yet (often a rookie)."}</p>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-fog">
            {muffedCitation(notes)} <a className="underline" href={muffedMeta.sourceUrl}>muffed.ai</a>
          </p>
          <Plain>
            <p>
              One checked fact for each player on {me.name}&apos;s {muffedMeta.season} roster, as of {muffedMeta.asOf}. Muffed picks the stat and
              checks it against NFL play-by-play data; the sentences are quoted word for word. Most figures are from the 2025 NFL season, so they
              show who a player was coming in, not how this season is going. Muffed scores fantasy points in half PPR, while this league is full
              PPR.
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
            Only real head-to-head games count here (regular season and playoffs, not the bonus game against the league median). Green means
            {" "}{me.name} owns the matchup. Red means the other manager does. Average margin is how many points per game {me.name} wins or loses by.
          </p>
        </Plain>
      </Section>
      <p className="mt-8 text-sm text-fog">
        More on the <a className="text-bulb underline" href="/records">record book</a>. <a className="text-bulb underline" href={`/og/manager/${encodeURIComponent(id)}`}>Share card</a> · <a className="text-bulb underline" href="/wrapped">Wrapped</a>.
      </p>
    </>
  );
}
