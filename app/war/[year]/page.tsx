import Link from "next/link";
import { getModel } from "@/lib/league";
import { warSeason, type WarRow } from "@/lib/value";
import { f1, f2, pct } from "@/lib/format";
import { Chip, NameLink, PageTitle, Plain, PlayerLink, Scroll, Section, YearTabs } from "@/components/ui";

export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.map((s) => ({ year: String(s.year) }));
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  return { title: `${year} wins above replacement` };
}

const SHOWN = 50;
const LISTED = 120;

function Rows({ rows, from }: { rows: WarRow[]; from: number }) {
  return (
    <tbody>
      {rows.map((r, i) => (
        <tr key={r.pid}>
          <td className="num text-fog">{from + i + 1}</td>
          <td>
            <PlayerLink pid={r.pid} name={r.name} pos={r.pos} />
          </td>
          <td className="text-sm">
            {r.managers.map((id, j) => (
              <span key={id}>
                {j > 0 && ", "}
                <NameLink id={id} />
              </span>
            ))}
          </td>
          <td className="r num">{r.starts}</td>
          <td className="r num">{f1(r.points)}</td>
          <td className={`r num font-semibold ${r.war >= 0 ? "text-win" : "text-loss"}`}>{f2(r.war)}</td>
          <td className="r num text-fog">{f2(r.perStart)}</td>
        </tr>
      ))}
    </tbody>
  );
}

const head = (
  <thead>
    <tr>
      <th>#</th>
      <th>Player</th>
      <th>Started by</th>
      <th className="r">Starts</th>
      <th className="r">Points</th>
      <th className="r">WAR</th>
      <th className="r">WAR per start</th>
    </tr>
  </thead>
);

export default async function WarYear({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  const w = warSeason(year);
  const rest = w.players.slice(SHOWN, LISTED);
  const unlisted = w.players.length - SHOWN - rest.length;
  const byPos = w.replacement.map((r) => ({ ...r, top: w.players.filter((p) => p.pos === r.pos).slice(0, 5) }));
  return (
    <>
      <PageTitle title={`${year} wins above replacement`} sub="How many games each starter won his team, compared with a player anyone could have picked up." />
      <YearTabs base="/war" years={getModel().seasons.map((s) => s.year)} active={year} />
      <Plain>
        <p>
          <strong>WAR</strong> (wins above replacement) measures what a player added over a replacement-level player at his position. It only
          looks at weeks he started in a regular-season game. The weekly median game and the playoffs are not counted, so WAR is in head-to-head
          wins only.
        </p>
        <p>
          <strong>Replacement score.</strong> Each regular-season week we rank every player at a position who scored on any league roster that
          week, and take the R-th best score. R is 12 times the lineup slots for that position, plus that position&apos;s share of {year} flex
          starts times 12 times the {w.flexSlots === 1 ? "one flex slot" : `${w.flexSlots} flex slots`} (rounded), plus 1. Kickers
          {w.replacement.some((r) => r.pos === "DEF") ? " and defenses" : ""} use 13. A score of exactly 0 is left out of the ranking, since it
          is almost always a bye or an injury. When fewer than R players scored that week, the lowest score is used. The weekly values are
          averaged into one replacement score per position for the season (table below).
        </p>
        <p>
          <strong>WAR for a week.</strong> Take the team&apos;s real score and find the share of the other 11 teams&apos; scores that week it
          beats (a tie counts half). That is the team&apos;s expected win rate. Then swap the player&apos;s points for the replacement score and
          do it again. The drop is his WAR for that week. A season&apos;s WAR is the sum over every week he started. A WAR of 1.00 is about one
          extra head-to-head win. WAR per start is WAR divided by starts.
        </p>
      </Plain>

      <Section title="Replacement scores">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Position</th>
                <th className="r">Flex share</th>
                <th className="r">R (rank used)</th>
                <th className="r">Replacement score</th>
                <th className="r">Short weeks</th>
              </tr>
            </thead>
            <tbody>
              {w.replacement.map((r) => (
                <tr key={r.pos}>
                  <td className="font-semibold">{r.pos}</td>
                  <td className="r num">{r.flexShare ? pct(r.flexShare) : "-"}</td>
                  <td className="r num">{r.rank}</td>
                  <td className="r num font-semibold">{f2(r.score)}</td>
                  <td className="r num text-fog">{r.shortWeeks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        <Plain>
          <p>
            Flex share is the share of {year} regular-season flex starts that went to that position. Short weeks are the weeks with fewer than R
            players at the position scoring on league rosters, where the lowest score was used instead.
          </p>
        </Plain>
      </Section>

      <Section title="Season leaderboard">
        <Scroll>
          <table className="tbl">
            {head}
            <Rows rows={w.players.slice(0, SHOWN)} from={0} />
          </table>
        </Scroll>
        {rest.length > 0 && (
          <details className="mt-3 rounded-md border border-chalk/10 bg-pitch/60 px-4 py-3">
            <summary className="cursor-pointer font-semibold">Ranks {SHOWN + 1} to {SHOWN + rest.length}</summary>
            <div className="mt-3">
              <Scroll>
                <table className="tbl">
                  {head}
                  <Rows rows={rest} from={SHOWN} />
                </table>
              </Scroll>
            </div>
          </details>
        )}
        <Plain>
          <p>
            The top {SHOWN + rest.length} of the {w.players.length} players who started at least one regular-season game, sorted by WAR.
            {unlisted > 0 && ` The other ${unlisted} are left off to keep the page light.`} A negative WAR means his team did worse with him than it
            would have with a replacement-level player.
          </p>
        </Plain>
      </Section>

      <Section title="Top 5 by position">
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {byPos.map((g) => (
            <li key={g.pos} className="rounded-md border border-chalk/10 bg-pitch/60 p-4">
              <p className="font-semibold text-bulb">{g.pos}</p>
              <ol className="mt-2 space-y-1 text-sm">
                {g.top.map((p) => (
                  <li key={p.pid} className="flex justify-between gap-3">
                    <PlayerLink pid={p.pid} name={p.name} />
                    <span className="num">
                      {f2(p.war)} <span className="text-fog">in {p.starts}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="WAR by manager">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>#</th>
                <th>Manager</th>
                <th className="r">Starts</th>
                <th className="r">Total WAR</th>
                <th className="r">WAR per start</th>
              </tr>
            </thead>
            <tbody>
              {w.managers.map((m, i) => (
                <tr key={m.ownerId}>
                  <td className="num text-fog">{i + 1}</td>
                  <td>
                    <Chip id={m.ownerId} />
                  </td>
                  <td className="r num">{m.starts}</td>
                  <td className="r num font-semibold">{f2(m.war)}</td>
                  <td className="r num text-fog">{f2(m.war / m.starts)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        <Plain>
          <p>
            Total WAR adds up the weekly WAR of every player a manager started in {year} regular-season games. A player traded mid-season counts
            for whoever started him that week. Individual WARs do not add up to a team&apos;s real wins, because each one is measured with the rest
            of that week&apos;s lineup left as it was. See the <Link href="/war" className="underline hover:text-bulb">all-time leaders</Link>.
          </p>
        </Plain>
      </Section>
    </>
  );
}
