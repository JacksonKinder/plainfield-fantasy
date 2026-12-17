import { DRAFT_POS, FLEX_POS, SLOT_GROUPS, titleFormula, type Finish, type Trait } from "@/lib/formula";
import { f1, f2, pct, signed } from "@/lib/format";
import { NameLink, Plain, PageTitle, Scroll, Section } from "@/components/ui";

export const metadata = { title: "Title formula" };

const fmt = (kind: Trait["kind"], v: number) => (kind === "share" ? pct(v) : kind === "points" ? f1(v) : f2(v));

const RESULT: Record<Finish, string> = { champion: "Champion", runnerUp: "Runner-up", playoff: "Playoffs", out: "Missed playoffs" };

export default function TitleFormula() {
  const { teams, groups, profile, formula, titles, era } = titleFormula();
  const clear = formula.filter((f) => Math.abs(f.d) >= 2 * f.se).length;
  return (
    <>
      <PageTitle title="Title formula" sub="What playoff teams and champions do differently, from the lineup to the draft." />
      <Plain>
        <p>
          Every number here uses the regular season only, the weeks before the playoffs start in week 15, for all {teams.length} team-seasons from 2022
          to 2026.
        </p>
        <p>
          Slot share is the part of a team&apos;s starting points that came from each slot group: QB, the RB slots, the WR slots, TE, FLEX, K and DEF. An
          empty slot counts as 0, and the shares add up to 100%. FLEX fill is the share of filled FLEX starts that went to an RB, a WR or a TE. Star power is
          the share of starting points from the team&apos;s 3 best scorers, counting only what each scored while in that team&apos;s lineup. Depth is bench
          points per week: points scored by rostered players who were not started, divided by weeks played. Draft shape is how many RBs, WRs, QBs and TEs
          the team took in rounds 1 to 3.
        </p>
        <p>
          Teams fall into four groups: champions, runners-up, other playoff teams and non-playoff teams. Only {titles} titles have been decided (2022 to
          2025), so the champion averages rest on {titles} teams. 2026 is still in its playoffs, so its 6 playoff teams sit with the other playoff teams
          and its other 6 teams with the non-playoff teams.
        </p>
        <p>
          The formula ranks every trait by standardized difference: the playoff-team average minus everyone else&apos;s average, divided by the standard
          deviation across all team-seasons. The 5 biggest gaps, plus or minus, make the list. DEF share only uses 2022 and 2023, the seasons with a DEF
          slot. Each gap comes with a rough standard error for groups this size; a gap smaller than twice its standard error could easily be chance.
        </p>
        <p>
          In 2022 and 2023 the lineup had 1 FLEX plus a DEF. From 2024 the DEF slot became a second FLEX, so the FLEX and DEF shares shift between the
          two eras.
        </p>
      </Plain>

      <Section
        title="The formula"
        note={
          <p className="mt-2 text-fog">
            The 5 traits that most separate playoff teams from the rest. {clear === 0 ? "None of them" : `${clear} of them`} clear{clear === 1 ? "s" : ""}{" "}
            twice the standard error, so treat this as a lean, not a law.
          </p>
        }
      >
        <ol className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {formula.map((f, i) => (
            <li key={f.trait.key} className="min-w-0 rounded-lg border border-chalk/10 bg-pitch/60 p-4">
              <p className="text-sm text-fog">
                <span className="num">{i + 1}.</span> Standardized difference <span className="num text-bulb">{signed(f.d, 2)}</span>
              </p>
              <p className="mt-1 text-lg font-semibold">{f.trait.label}</p>
              <p className="mt-2 text-sm">
                Playoff teams <span className="num">{fmt(f.trait.kind, f.playoffMean)}</span>, everyone else{" "}
                <span className="num">{fmt(f.trait.kind, f.restMean)}</span>, champions <span className="num">{fmt(f.trait.kind, f.champMean)}</span>. Spread
                across all teams <span className="num">{fmt(f.trait.kind, f.spread)}</span>.
              </p>
              <p className="mt-2 text-sm text-fog">
                {f.n1} playoff teams against {f.n2} others, and {f.champN} champions. Standard error about <span className="num">{f2(f.se)}</span>
                {Math.abs(f.d) >= 2 * f.se
                  ? ", so the gap is bigger than the usual noise for groups this size, but it still rests on few teams."
                  : `, so a gap under ${f2(2 * f.se)} is inside the usual noise and this one could be chance.`}
              </p>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Group profiles" note={<p className="mt-2 text-fog">The average of every trait for each group. The number of team-seasons is under each group.</p>}>
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Trait</th>
                {groups.map((g) => (
                  <th key={g.finish} className="r">
                    {g.label}
                    <br />
                    <span className="num font-normal text-fog">{g.n}</span>
                  </th>
                ))}
                <th className="r">
                  All
                  <br />
                  <span className="num font-normal text-fog">{teams.length}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {profile.map((p) => (
                <tr key={p.trait.key}>
                  <td>{p.trait.label}</td>
                  {p.byGroup.map((v, i) => (
                    <td key={i} className="r num">
                      {fmt(p.trait.kind, v)}
                    </td>
                  ))}
                  <td className="r num">{fmt(p.trait.kind, p.all)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>

      <Section
        title="The DEF slot against the second FLEX"
        note={
          <p className="mt-2 text-fog">
            Average points per team per regular-season week from each slot. Sleeper lists the two FLEX starters in the order the manager set them, so
            &quot;second FLEX&quot; is the one listed second. The weaker FLEX is the lower of the two each week, which is a low bar by design.
          </p>
        }
      >
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Slot</th>
                <th>Seasons</th>
                <th className="r">Points per week</th>
                <th className="r">Team-weeks</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>DEF</td>
                <td>2022 and 2023</td>
                <td className="r num">{f1(era.def)}</td>
                <td className="r num">{era.defWeeks}</td>
              </tr>
              <tr>
                <td>FLEX (the only one)</td>
                <td>2022 and 2023</td>
                <td className="r num">{f1(era.flexEarly)}</td>
                <td className="r num">{era.defWeeks}</td>
              </tr>
              <tr>
                <td>First FLEX</td>
                <td>2024 on</td>
                <td className="r num">{f1(era.flex1)}</td>
                <td className="r num">{era.lateWeeks}</td>
              </tr>
              <tr>
                <td>Second FLEX</td>
                <td>2024 on</td>
                <td className="r num">{f1(era.flex2)}</td>
                <td className="r num">{era.lateWeeks}</td>
              </tr>
              <tr>
                <td>Weaker FLEX of the two</td>
                <td>2024 on</td>
                <td className="r num">{f1(era.flexLow)}</td>
                <td className="r num">{era.lateWeeks}</td>
              </tr>
            </tbody>
          </table>
        </Scroll>
        <p className="mt-3 max-w-[68ch] text-sm">
          The second FLEX scores <span className="num text-bulb">{signed(era.flex2 - era.def)}</span> points per week against what the DEF slot scored. The
          weaker FLEX of the two, taken each week, comes in at <span className="num">{signed(era.flexLow - era.def)}</span> against it.{" "}
          {era.scoringSame ? "The scoring settings were the same in 2023 and 2024, so both eras count points the same way." : "The scoring settings changed between 2023 and 2024, so compare the eras with care."}
        </p>
        <h3 className="mt-8 text-lg font-semibold">Who fills FLEX, then and now</h3>
        <div className="mt-3">
          <Scroll>
            <table className="tbl">
              <thead>
                <tr>
                  <th>Position</th>
                  <th className="r">2022 and 2023</th>
                  <th className="r">2024 on</th>
                </tr>
              </thead>
              <tbody>
                {FLEX_POS.map((p) => (
                  <tr key={p}>
                    <td>{p}</td>
                    <td className="r num">{pct(era.fillEarly[p])}</td>
                    <td className="r num">{pct(era.fillLate[p])}</td>
                  </tr>
                ))}
                <tr>
                  <td className="text-fog">Filled FLEX starts</td>
                  <td className="r num text-fog">{era.fillEarly.n}</td>
                  <td className="r num text-fog">{era.fillLate.n}</td>
                </tr>
              </tbody>
            </table>
          </Scroll>
        </div>
      </Section>

      <Section title="Every team-season" note={<p className="mt-2 text-fog">Slot shares, star power, depth and draft shape for each team, by season and final regular-season rank.</p>}>
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Year</th>
                <th>Manager</th>
                <th>Result</th>
                {SLOT_GROUPS.map((g) => (
                  <th key={g} className="r">
                    {g}
                  </th>
                ))}
                <th className="r">Star</th>
                <th className="r">Depth</th>
                <th>Rounds 1 to 3</th>
              </tr>
            </thead>
            <tbody>
              {teams.map((t) => (
                <tr key={`${t.year}-${t.ownerId}`}>
                  <td className="num">{t.year}</td>
                  <td>
                    <NameLink id={t.ownerId} />
                  </td>
                  <td className={t.finish === "champion" ? "text-bulb" : t.playoff ? "" : "text-fog"}>{RESULT[t.finish]}</td>
                  {SLOT_GROUPS.map((g) => (
                    <td key={g} className="r num">
                      {g === "DEF" && !t.early ? "" : pct(t.slot[g])}
                    </td>
                  ))}
                  <td className="r num">{pct(t.star)}</td>
                  <td className="r num">{f1(t.depth)}</td>
                  <td className="num">
                    {DRAFT_POS.filter((p) => t.draft[p] > 0)
                      .map((p) => `${t.draft[p]} ${p}`)
                      .join(", ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>
    </>
  );
}
