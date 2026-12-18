import { draftReceipts, type Receipt, type Tag } from "@/lib/moves";
import { getModel } from "@/lib/league";
import { f1, signed } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section, YearTabs } from "@/components/ui";

function TagPill({ tag }: { tag: Tag }) {
  if (!tag) return <span className="text-fog">-</span>;
  return <span className={`rounded px-2 py-0.5 text-xs font-semibold ${tag === "yikes" ? "bg-loss text-chalk" : "bg-win text-turf"}`}>{tag}</span>;
}

function Rows({ rows, label, showOwner }: { rows: Receipt[]; label: string; showOwner?: boolean }) {
  return (
    <Scroll>
      <table className="tbl">
        <thead>
          <tr>
            {showOwner && <th>Manager</th>}
            <th>{label}</th>
            <th className="r">Pick</th>
            <th className="r">Market</th>
            <th className="r">Gap</th>
            <th className="r">Points</th>
            <th className="r">Pos rank</th>
            <th>Verdict</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.pick}>
              {showOwner && (
                <td>
                  <Chip id={r.ownerId} />
                </td>
              )}
              <td className="font-semibold">
                {r.name} <span className="text-fog">{r.pos}</span>
              </td>
              <td className="r num">
                {r.round}.{String(((r.pick - 1) % 12) + 1).padStart(2, "0")} (#{r.pick})
              </td>
              <td className="r num">{r.ref !== null ? f1(r.ref) : "-"}</td>
              <td className={`r num ${r.gap === null ? "" : r.gap > 0 ? "text-win" : "text-loss"}`}>{r.gap !== null ? signed(r.gap) : "-"}</td>
              <td className="r num">{f1(r.pts)}</td>
              <td className="r num">{r.posRank}</td>
              <td>
                <TagPill tag={r.tag} />
              </td>
            </tr>
          ))}
          {!rows.length && (
            <tr>
              <td colSpan={showOwner ? 8 : 7} className="text-fog">
                None.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </Scroll>
  );
}

export function DraftReceiptsView({ year }: { year: number }) {
  const years = getModel().seasons.filter((s) => s.year).map((s) => s.year).sort((a, b) => b - a);
  const d = draftReceipts(year);
  return (
    <>
      <PageTitle title="Draft receipts" sub="The boldest picks of each draft, and how they aged." />
      <YearTabs base="/drafts/draft-receipts" years={years} active={year} />
      <Plain>
        <p>
          Gap is the pick number minus the market pick. A negative gap is a reach, a positive gap is a value. Points are regular season points, and
          pos rank is where he finished among every player at his position that a team rostered. Each manager&apos;s two biggest reaches and two
          best late picks (round 7 or later, taken at or after their market spot) are tagged from the result: <strong>told you so</strong> for a top 12 finish at his position,{" "}
          <strong>yikes</strong> for 25th or worse. Kickers and defenses are left out.
        </p>
        {d &&
          (d.mode === "adp" ? (
            <p>
              Market means average draft position from public drafts. {d.matched} of {d.total} QB, RB, WR and TE picks were matched by name.
            </p>
          ) : (
            <p>
              <strong>No usable ADP for {year}.</strong> The market column is instead the pick slot his finish was worth: the Nth earliest pick spent
              at his position, where N is his position rank. That is judged with hindsight, so a reach here means he finished worse than where he
              went.
            </p>
          ))}
        {d?.partial && <p>This season&apos;s playoffs are still being played. Points and ranks cover the regular season through week {d.throughWeek}, which is finished.</p>}
      </Plain>
      {!d ? (
        <p className="mt-6 text-fog">No draft found for {year}.</p>
      ) : (
        <>
          <Section title="Biggest reaches in the league">
            <Rows rows={d.reaches} label="Player" showOwner />
          </Section>
          <Section title="Best late-round picks in the league">
            <Rows rows={d.steals} label="Player" showOwner />
          </Section>
          <Section title="By manager">
            <div className="space-y-3">
              {d.managers.map((m) => (
                <details key={m.ownerId} className="rounded-md border border-chalk/10 bg-pitch/60 px-4 py-3">
                  <summary className="cursor-pointer font-semibold">
                    <Chip id={m.ownerId} link={false} /> <span className="font-normal text-fog">{m.toldYouSo} told you so, {m.yikes} yikes</span>
                  </summary>
                  <div className="mt-3 space-y-4">
                    <Rows rows={m.reaches} label="Biggest reaches" />
                    <Rows rows={m.steals} label="Late-round picks" />
                  </div>
                </details>
              ))}
            </div>
          </Section>
        </>
      )}
    </>
  );
}
