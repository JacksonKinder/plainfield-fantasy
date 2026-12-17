import { entrants, officialRun, tournamentOdds, OFFICIAL_SEED, ODDS_SIMS } from "@/lib/party";
import { inflation } from "@/lib/insights";
import { season } from "@/lib/league";
import { PartyBracket } from "@/components/PartyBracket";
import { Chip, PageTitle, Plain, Scroll, Section } from "@/components/ui";
import { f1, pct } from "@/lib/format";

export const metadata = { title: "All-time tournament" };

export default function Tournament() {
  const list = entrants();
  const odds = tournamentOdds();
  const byKey = new Map(list.map((e) => [e.key, e]));
  const top = list[0];
  const era = inflation();
  const years = [...new Set(list.map((e) => e.year))].sort((a, b) => a - b);
  const favorite = byKey.get(odds.rows[0].key)!;
  // Team-seasons whose regular season is not over yet.
  const partial = list.filter((e) => e.scores.length < season(e.year).playoffStart - 1);
  return (
    <>
      <PageTitle title="All-time tournament" sub={`Every team-season from ${years[0]} to ${years[years.length - 1]} in one bracket, played with real weekly scores.`} />
      <Plain>
        <p>
          All {list.length} team-seasons enter. Each entrant brings its real regular-season weekly scores, adjusted for how much scoring there was
          that year: a score is divided by its season&apos;s average weekly score and multiplied by the all-time average ({f1(era.allTimeMean)}), so a
          big week in a low-scoring year counts for more. Seeds go by adjusted points a week. {top.name}&apos;s {top.year} team is the 1 seed at{" "}
          {f1(top.avg)}.
        </p>
        <p>
          The bracket has 64 spots, so seeds 1 to 4 get a first-round bye. In each game, both teams pull one of their own real weekly scores at random
          and the higher one wins. A tie is replayed. The championship is a best of three. The draws use a fixed seed, so the official run is the same
          for everyone. Press reveal to watch it one round at a time, or run a new tournament for a different draw.
        </p>
        <p>
          The odds below come from running the whole bracket {ODDS_SIMS.toLocaleString()} times. The {favorite.year} {favorite.name} team is the
          favorite at {pct(odds.rows[0].title)}.
          {partial.length > 0 && ` Teams from ${partial[0].year} use only the weeks played so far.`}
        </p>
      </Plain>

      <Section title="The bracket">
        <PartyBracket entrants={list} official={officialRun()} officialSeed={OFFICIAL_SEED} />
      </Section>

      <Section title="Title odds">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Seed</th>
                <th>Team-season</th>
                <th className="r">Adjusted a week</th>
                <th className="r">Final Four</th>
                <th className="r">Title</th>
              </tr>
            </thead>
            <tbody>
              {odds.rows.slice(0, 20).map((r) => {
                const e = byKey.get(r.key)!;
                return (
                  <tr key={r.key}>
                    <td className="num">{e.seed}</td>
                    <td>
                      <Chip id={e.ownerId} /> <span className="num text-fog">{e.year}</span>
                      {e.champ && <span className="ml-2 rounded-full bg-bulb px-2 py-0.5 text-xs font-bold text-turf">Real champion</span>}
                      <span className="block text-xs text-fog">{e.team}</span>
                    </td>
                    <td className="r num">{f1(e.avg)}</td>
                    <td className="r num">{pct(r.final4)}</td>
                    <td className="r num font-semibold">{pct(r.title)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Scroll>
      </Section>

      <Section title="By manager" note={<p className="mt-2 text-fog">Each manager&apos;s title chances added up across all of their team-seasons.</p>}>
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Manager</th>
                <th className="r">Team-seasons</th>
                <th>Best entry</th>
                <th className="r">Title chance</th>
              </tr>
            </thead>
            <tbody>
              {odds.managers.map((m) => {
                const best = byKey.get(m.best)!;
                return (
                  <tr key={m.ownerId}>
                    <td>
                      <Chip id={m.ownerId} />
                    </td>
                    <td className="r num">{m.entries}</td>
                    <td>
                      <span className="num">{best.year}</span> <span className="text-fog">seed {best.seed}</span>
                    </td>
                    <td className="r num font-semibold">{pct(m.title)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Scroll>
      </Section>

      <Section title="The full field">
        <details className="rounded-md border border-chalk/10 bg-pitch/60 px-4 py-3">
          <summary className="cursor-pointer font-semibold">All {list.length} seeds</summary>
          <div className="mt-3">
            <Scroll>
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Seed</th>
                    <th>Team-season</th>
                    <th className="r">Weeks</th>
                    <th className="r">Adjusted a week</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((e) => (
                    <tr key={e.key}>
                      <td className="num">{e.seed}</td>
                      <td>
                        <span className="font-semibold" style={{ color: e.color }}>
                          {e.name}
                        </span>{" "}
                        <span className="num text-fog">{e.year}</span> <span className="text-fog">{e.team}</span>
                      </td>
                      <td className="r num">{e.scores.length}</td>
                      <td className="r num">{f1(e.avg)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Scroll>
          </div>
        </details>
      </Section>
    </>
  );
}
