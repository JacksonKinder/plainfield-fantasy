import { adpBoard } from "@/lib/nfl";
import { keeperTable } from "@/lib/tools";
import { getModel, manager } from "@/lib/league";
import { draftDna } from "@/lib/identity";
import { MockDraft } from "@/components/MockDraft";
import { MIN_DRAFTS, type Bot } from "@/lib/bots";
import { Chip, Plain, PageTitle, Scroll, Section } from "@/components/ui";
import { signed } from "@/lib/format";

export const metadata = { title: "Draft day" };

const OWNER = "869661286601011200"; // kinderrrrrrrr, the site owner
const r4 = (n: number) => Math.round(n * 1e4) / 1e4;

// Depth: how fast a bot's pick weights fall off down the board. 0.47 is about the generic bots' falloff; each pick
// a manager reaches beyond the league's average reach adds 0.05, each pick they wait takes 0.05 away (0.3 to 0.7).
const BASE_DEPTH = 0.47;
const depthOf = (reach: number | null, avg: number) => (reach == null ? BASE_DEPTH : Math.min(0.7, Math.max(0.3, BASE_DEPTH + 0.05 * (reach - avg))));

function managerBots(): Bot[] {
  const dna = new Map(draftDna().map((d) => [d.id, d]));
  const active = Object.values(getModel().managers).filter((m) => m.active);
  const reaches = active.map((m) => dna.get(m.id)?.reach).filter((r): r is number => r != null);
  const avgReach = reaches.length ? reaches.reduce((a, b) => a + b, 0) / reaches.length : 0;
  return active
    .map((m) => {
      const d = dna.get(m.id);
      return {
        id: m.id,
        name: m.name,
        color: m.color,
        drafts: d?.drafts ?? 0,
        share: d?.share.map((row) => row.map(r4)) ?? [],
        reach: d?.reach ?? null,
        firstQb: d?.firstQb ?? null,
        firstTe: d?.firstTe ?? null,
        depth: r4(depthOf(d?.reach ?? null, avgReach)),
      };
    });
}

export default function DraftDay() {
  const b = adpBoard();
  const keepers = keeperTable();
  const bots = managerBots();
  const me = bots.some((x) => x.id === OWNER) ? OWNER : bots[0]?.id ?? "";
  const noDef = !getModel().current.rosterPositions.includes("DEF");
  return (
    <>
      <PageTitle title="Draft day" sub="Practice your draft and find your best keeper." />
      <Section title="Mock draft">
        <Plain>
          <p>
            Choose how the bots draft, pick your draft slot and start. It is a 12-team, 15-round snake draft, so the order reverses every
            round. Click a player when you are on the clock. The board uses the latest ADP (average draft position) available, which is {b.year}.
          </p>
          <p>
            <strong>Generic bots</strong> fill the other eleven seats. Each one takes one of the 4 best players left by ADP, picked at random with
            weights of 55%, 25%, 13% and 7%. A bot takes at most 2 QBs (the second not before round 6), at most 2 TEs and no kicker or defense before
            round 12.
          </p>
          <p>
            <strong>Real managers</strong> fills the seats with this season&apos;s other managers. You choose which manager you are. The order
            starts as a random shuffle; <strong>Shuffle order</strong> deals a new one and changing your draft slot swaps you into that seat. Each
            manager bot drafts from its <strong>draft DNA</strong>, built from its real past drafts. It looks at the 8 best players left by ADP.
            How far down that list it is willing to go comes from the manager&apos;s reach (how many picks before ADP it usually takes players)
            compared with the league average: each step down the list keeps {Math.round(BASE_DEPTH * 100)}% of the weight of the one above it,
            plus 5 points for every pick the manager reaches more than average and minus 5 for every pick less (kept between 30% and 70%). That
            weight is multiplied by the share of picks the manager spends on that position in that part of the draft (rounds 1 to 3, 4 to 8, or 9
            and later) plus 5 percentage points, so no position drops to zero.
          </p>
          <p>
            Hard rules for manager bots: no QB until one round before the manager&apos;s average first-QB round, no TE until one round before its
            average first-TE round, at most 2 QBs (the second not before round 6), at most 2 TEs, no kicker before round 12
            {noDef ? ", and no defense at all because this season's roster has no defense slot" : " and no defense before round 12"}. If no player left fits
            those rules, the bot takes the best player left by ADP. A manager
            with fewer than {MIN_DRAFTS} drafts on record drafts like a generic bot. Each bot pick shows the number behind it, and the draft board
            shows every pick by manager and round.
          </p>
        </Plain>
        {b.rows.length ? <MockDraft board={b.rows.slice(0, 220).map((r) => (r.pos === "PK" ? { ...r, pos: "K" } : r))} year={b.year} bots={bots} me={me} noDef={noDef} /> : <p className="mt-4 text-fog">ADP data has not been loaded yet. Run npm run fetch-nfl.</p>}
      </Section>

      <Section title="Keeper helper">
        <Plain>
          <p>
            The league allows one keeper. A good keeper is a player you drafted late who now scores like an early pick. For each player we compare
            the round he was drafted in this season with the round his points a game say he is worth (his rank among all rostered players, 12 to a
            round). <strong>Bargain</strong> is drafted round minus worth. A big positive number means a steal. This assumes a keeper costs his draft
            round. Check your league&apos;s keeper rule before you decide.
          </p>
        </Plain>
        <div className="divide-y divide-chalk/10 rounded-md border border-chalk/10 bg-pitch/60">
          {keepers.map((k) => (
            <details key={k.ownerId} className="px-4 py-2.5">
              <summary className="cursor-pointer font-semibold pointer-coarse:py-1.5" style={{ color: manager(k.ownerId).color }}>
                {manager(k.ownerId).name}{" "}
                <span className="font-normal text-fog">
                  {k.rows[0] ? `best bargain: ${k.rows[0].name} (${signed(k.rows[0].surplus, 0)})` : "no drafted players"}
                </span>
              </summary>
              <div className="mt-3">
                <Scroll>
                  <table className="tbl">
                    <thead>
                      <tr>
                        <th>Player</th>
                        <th className="r">Drafted in round</th>
                        <th className="r">Worth round</th>
                        <th className="r">Bargain</th>
                        <th className="r">Points a game</th>
                      </tr>
                    </thead>
                    <tbody>
                      {k.rows.map((r) => (
                        <tr key={r.name}>
                          <td>
                            {r.name} <span className="text-fog">{r.pos}</span>
                          </td>
                          <td className="r num">{r.drafted}</td>
                          <td className="r num">{r.implied}</td>
                          <td className={`r num font-semibold ${r.surplus > 0 ? "text-win" : r.surplus < 0 ? "text-loss" : ""}`}>{signed(r.surplus, 0)}</td>
                          <td className="r num">{r.ppg.toFixed(1)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Scroll>
                <p className="mt-2 text-sm text-fog">
                  <Chip id={k.ownerId} />
                </p>
              </div>
            </details>
          ))}
        </div>
      </Section>
    </>
  );
}
