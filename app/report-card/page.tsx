import { BACKTEST_FROM, GRADES, TITLE_SIMS, grade, reportCard, type Bin, type Method, type Score } from "@/lib/models";
import { pct } from "@/lib/format";
import { Legend } from "@/components/charts";
import { NameLink, PageTitle, Plain, Scroll, Section, Takeaway } from "@/components/ui";

export const metadata = { title: "Model report card" };

const f3 = (n: number) => n.toFixed(3);
const NAMES: Record<Method, string> = { model: "Matchup model", elo: "Elo", ppg: "Higher points per game so far" };
const COLORS = { model: "#ff8433", elo: "#6fb7e8" };

function CalibrationChart({ model, elo }: { model: Bin[]; elo: Bin[] }) {
  const W = 860, H = 360;
  const pad = { l: 52, r: 16, t: 14, b: 44 };
  const X = (v: number) => pad.l + ((v - 0.5) * (W - pad.l - pad.r)) / 0.5;
  const Y = (v: number) => pad.t + ((1 - v) * (H - pad.t - pad.b)) / 1;
  const dots = (bins: Bin[], color: string, label: string) =>
    bins
      .filter((b) => b.games)
      .map((b) => (
        <circle key={`${label}-${b.lo}`} cx={X(b.predicted)} cy={Y(b.actual)} r={4 + Math.sqrt(b.games)} fill={color} fillOpacity="0.75">
          <title>{`${label}, ${Math.round(b.lo * 100)} to ${Math.round(b.hi * 100)}%: predicted ${pct(b.predicted)}, won ${pct(b.actual)} of ${b.games} games`}</title>
        </circle>
      ));
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Predicted favorite chance against how often favorites won" className="w-full">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={Y(t)} y2={Y(t)} stroke="rgb(246 248 255 / 0.1)" />
            <text x={pad.l - 8} y={Y(t) + 4} textAnchor="end" fontSize="11" fill="#b4c4f2">
              {Math.round(t * 100)}%
            </text>
          </g>
        ))}
        {[0.5, 0.6, 0.7, 0.8, 0.9, 1].map((t) => (
          <text key={t} x={X(t)} y={H - 24} textAnchor="middle" fontSize="11" fill="#b4c4f2">
            {Math.round(t * 100)}%
          </text>
        ))}
        <line x1={X(0.5)} y1={Y(0.5)} x2={X(1)} y2={Y(1)} stroke="rgb(246 248 255 / 0.45)" strokeDasharray="5 5" />
        {dots(model, COLORS.model, NAMES.model)}
        {dots(elo, COLORS.elo, NAMES.elo)}
        <text x={(pad.l + W - pad.r) / 2} y={H - 4} textAnchor="middle" fontSize="12" fill="#b4c4f2">
          Predicted chance for the favorite
        </text>
        <text transform={`translate(14 ${H / 2}) rotate(-90)`} textAnchor="middle" fontSize="12" fill="#b4c4f2">
          How often the favorite won
        </text>
      </svg>
      <Legend
        items={[
          { label: NAMES.model, color: COLORS.model },
          { label: NAMES.elo, color: COLORS.elo },
          { label: "Dashed line: perfect calibration", color: "rgb(246 248 255 / 0.45)" },
        ]}
      />
    </div>
  );
}

function BinCells({ b }: { b: Bin }) {
  return b.games ? (
    <>
      <td className="r num">{b.games}</td>
      <td className="r num">{pct(b.predicted)}</td>
      <td className="r num">{pct(b.actual)}</td>
    </>
  ) : (
    <>
      <td className="r num text-fog">0</td>
      <td className="r num text-fog">-</td>
      <td className="r num text-fog">-</td>
    </>
  );
}

const binLabel = (b: Bin) => `${Math.round(b.lo * 100)} to ${Math.round(b.hi * 100)}%`;
const skillTone = (s: Score) => (s.skill >= 0 ? "text-win" : "text-loss");

export default function ReportCardPage() {
  const r = reportCard();
  const o = r.overall;
  const first = r.seasons[0].year, last = r.seasons[r.seasons.length - 1].year;
  return (
    <>
      <PageTitle title="Model report card" sub="How good are the site's win chances?" />
      <Plain>
        <p>
          <strong>What is tested.</strong> The matchup model turns two teams&apos; scoring averages (half season, half last 6 weeks) and week-to-week
          swings into a win chance. Here it is rebuilt game by game from only that team&apos;s earlier weeks, so it never sees the future. Testing
          starts in week {BACKTEST_FROM} and covers {o.model.games} regular-season and title-bracket games from {first} to {last}.
        </p>
        <p>
          <strong>Compared with</strong> Elo (the site&apos;s rating), a rule that always picks the team with the higher points per game so far, and a
          coin flip (50% every time).
        </p>
        <p>
          <strong>Scoring.</strong> Accuracy is how often the favorite won. The Brier score is the average squared miss between the chance given and
          the result, where lower is better and a coin flip scores 0.25. The skill score is 1 minus the Brier score divided by 0.25, so above 0 beats a
          coin flip. Grades: {GRADES.map(([g, cut]) => `${g} at ${cut.toFixed(2)} or more`).join(", ")}, F below 0.
        </p>
        <p>
          <strong>Title odds.</strong> For each finished season we rerun the title simulation as of the start of the playoffs ({TITLE_SIMS.toLocaleString("en-US")}{" "}
          bracket plays) and show the real champion&apos;s chance and rank among the 6 playoff teams.
        </p>
      </Plain>

      <Section title="The grade">
        <div className="grid gap-3 sm:grid-cols-2">
          {(["model", "elo"] as const).map((k) => (
            <div key={k} className="rounded-md border border-chalk/10 bg-pitch/60 p-5">
              <p className="text-fog">{NAMES[k]}</p>
              <p className="display text-6xl text-bulb">{o[k].grade}</p>
              <p className="num mt-1">
                Skill score <span className={skillTone(o[k])}>{f3(o[k].skill)}</span>, Brier {f3(o[k].brier)}, {pct(o[k].accuracy)} of favorites won
              </p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Against simple rules" note={<p className="mt-2 text-fog">All {o.model.games} backtested games together.</p>}>
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Method</th>
                <th className="r">Accuracy</th>
                <th className="r">Brier</th>
                <th className="r">Log loss</th>
                <th className="r">Skill score</th>
                <th className="r">Grade</th>
              </tr>
            </thead>
            <tbody>
              {(["model", "elo", "ppg"] as const).map((k) => (
                <tr key={k}>
                  <td>{NAMES[k]}</td>
                  <td className="r num">{pct(o[k].accuracy)}</td>
                  <td className="r num">{f3(o[k].brier)}</td>
                  <td className="r num">{o[k].logLoss == null ? "-" : f3(o[k].logLoss)}</td>
                  <td className={`r num ${skillTone(o[k])}`}>{f3(o[k].skill)}</td>
                  <td className="r num font-semibold">{o[k].grade}</td>
                </tr>
              ))}
              <tr>
                <td>Coin flip</td>
                <td className="r num">50.0%</td>
                <td className="r num">0.250</td>
                <td className="r num">0.693</td>
                <td className="r num">0.000</td>
                <td className="r num font-semibold">{grade(0)}</td>
              </tr>
            </tbody>
          </table>
        </Scroll>
      </Section>

      <Section title="Season by season">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Season</th>
                <th className="r">Games</th>
                <th className="r">Model accuracy</th>
                <th className="r">Model Brier</th>
                <th className="r">Model log loss</th>
                <th className="r">Model grade</th>
                <th className="r">Elo accuracy</th>
                <th className="r">Elo Brier</th>
                <th className="r">Elo grade</th>
                <th className="r">Points per game rule</th>
              </tr>
            </thead>
            <tbody>
              {r.seasons.map((s) => (
                <tr key={s.year}>
                  <td className="num">
                    {s.year}
                    {!s.complete && <span className="text-fog"> so far</span>}
                  </td>
                  <td className="r num">{s.scores.model.games}</td>
                  <td className="r num">{pct(s.scores.model.accuracy)}</td>
                  <td className="r num">{f3(s.scores.model.brier)}</td>
                  <td className="r num">{f3(s.scores.model.logLoss!)}</td>
                  <td className={`r num font-semibold ${skillTone(s.scores.model)}`}>{s.scores.model.grade}</td>
                  <td className="r num">{pct(s.scores.elo.accuracy)}</td>
                  <td className="r num">{f3(s.scores.elo.brier)}</td>
                  <td className={`r num font-semibold ${skillTone(s.scores.elo)}`}>{s.scores.elo.grade}</td>
                  <td className="r num">{pct(s.scores.ppg.accuracy)}</td>
                </tr>
              ))}
              <tr>
                <td className="font-semibold">All</td>
                <td className="r num">{o.model.games}</td>
                <td className="r num">{pct(o.model.accuracy)}</td>
                <td className="r num font-semibold">{f3(o.model.brier)}</td>
                <td className="r num">{f3(o.model.logLoss!)}</td>
                <td className="r num font-semibold">{o.model.grade}</td>
                <td className="r num">{pct(o.elo.accuracy)}</td>
                <td className="r num">{f3(o.elo.brier)}</td>
                <td className="r num font-semibold">{o.elo.grade}</td>
                <td className="r num">{pct(o.ppg.accuracy)}</td>
              </tr>
            </tbody>
          </table>
        </Scroll>
      </Section>

      <Section
        title="Calibration"
        note={<p className="mt-2 text-fog">Each dot is one group of favorites. A dot on the dashed line means the chance given matched how often they won. Bigger dots hold more games.</p>}
      >
        <CalibrationChart model={r.calibration.model} elo={r.calibration.elo} />
        <div className="mt-4">
          <Scroll>
            <table className="tbl">
              <thead>
                <tr>
                  <th>Favorite&apos;s chance</th>
                  <th className="r">Model games</th>
                  <th className="r">Predicted</th>
                  <th className="r">Won</th>
                  <th className="r">Elo games</th>
                  <th className="r">Predicted</th>
                  <th className="r">Won</th>
                </tr>
              </thead>
              <tbody>
                {r.calibration.model.map((b, i) => (
                  <tr key={b.lo}>
                    <td className="num">{binLabel(b)}</td>
                    <BinCells b={b} />
                    <BinCells b={r.calibration.elo[i]} />
                  </tr>
                ))}
              </tbody>
            </table>
          </Scroll>
        </div>
        <div className="mt-4 space-y-3">
          {r.seasons.map((s) => (
            <details key={s.year} className="rounded-md border border-chalk/10 bg-pitch/60 px-4 py-3">
              <summary className="cursor-pointer font-semibold">{s.year} matchup model calibration</summary>
              <div className="mt-3">
                <Scroll>
                  <table className="tbl">
                    <thead>
                      <tr>
                        <th>Favorite&apos;s chance</th>
                        <th className="r">Games</th>
                        <th className="r">Predicted</th>
                        <th className="r">Won</th>
                      </tr>
                    </thead>
                    <tbody>
                      {s.calibration.map((b) => (
                        <tr key={b.lo}>
                          <td className="num">{binLabel(b)}</td>
                          <BinCells b={b} />
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Scroll>
              </div>
            </details>
          ))}
        </div>
      </Section>

      <Section title="Title odds before the playoffs" note={<p className="mt-2 text-fog">Where the eventual champion stood when the bracket was set. Rank 1 means the model&apos;s favorite.</p>}>
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Season</th>
                <th>Champion</th>
                <th className="r">Seed</th>
                <th className="r">Title chance</th>
                <th className="r">Rank of 6</th>
                <th>Model favorite</th>
              </tr>
            </thead>
            <tbody>
              {r.titles.map((t) => (
                <tr key={t.year}>
                  <td className="num">{t.year}</td>
                  <td>
                    <NameLink id={t.champion} />
                  </td>
                  <td className="r num">{t.rows.find((x) => x.ownerId === t.champion)?.seed}</td>
                  <td className="r num font-semibold">{pct(t.champChance)}</td>
                  <td className="r num">{t.champRank}</td>
                  <td>
                    <NameLink id={t.rows[0].ownerId} /> <span className="num text-fog">{pct(t.rows[0].title)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {r.titles.map((t) => (
            <details key={t.year} className="rounded-md border border-chalk/10 bg-pitch/60 px-4 py-3">
              <summary className="cursor-pointer font-semibold">{t.year}: all 6 playoff teams</summary>
              <ol className="mt-3 space-y-1 text-sm">
                {t.rows.map((x) => (
                  <li key={x.ownerId} className="flex justify-between gap-3">
                    <span>
                      <NameLink id={x.ownerId} /> <span className="text-fog">seed {x.seed}</span>
                      {x.ownerId === t.champion && <span className="text-bulb"> champion</span>}
                    </span>
                    <span className="num">{pct(x.title)}</span>
                  </li>
                ))}
              </ol>
            </details>
          ))}
        </div>
      </Section>
      <Takeaway
        points={[
          `The site's win chances get a grade of ${o.model.grade}: the favorite won ${pct(o.model.accuracy)} of ${o.model.games} games.`,
          o.model.skill < 0.02
            ? "That is no better than a coin flip, so treat any win chance on this site as a rough guide, not a prediction."
            : "That beats a coin flip, but fantasy games are close to random, so treat a win chance as a guide, not a promise.",
          `The simple rule of picking the team with the higher points per game so far got ${pct(o.ppg.accuracy)}, ${o.ppg.accuracy > o.model.accuracy ? "better" : "no better"} than the model.`,
        ]}
      />
    </>
  );
}
