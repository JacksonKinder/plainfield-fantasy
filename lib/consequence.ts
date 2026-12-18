// Did a big play matter to a league matchup? Pure rules, no data access, so they can be tested.

export type Verdict = {
  /** "decided": the team that started the player won by less than the play was worth. "bench": the player sat on the bench, the team lost by less than the play was worth. */
  kind: "decided" | "bench";
  /** How much bigger the play was than the margin (decided), or than the margin of the loss (bench). Always above zero. */
  swing: number;
  /** The final margin of the matchup, as a positive number. */
  margin: number;
};

const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * `pts` is what the play was worth to the team that had the player. Without those points a team that won by `margin`
 * would have lost, or tied (decided); a team that lost by `margin` and left the player on the bench would have won had
 * he started in place of a player who scored nothing, which is an upper bound (bench). Ties are never counted.
 */
export function verdict(i: { started: boolean; pts: number; myScore: number; oppScore: number }): Verdict | null {
  const margin = Math.round((i.myScore - i.oppScore) * 100) / 100; // scores have two decimals, so keep both
  if (i.started && margin > 0 && i.pts >= margin) return { kind: "decided", swing: r1(i.pts - margin), margin };
  if (!i.started && margin < 0 && i.pts > -margin) return { kind: "bench", swing: r1(i.pts + margin), margin: -margin };
  return null;
}

/** One line for a verdict, with the real names filled in. */
export function verdictText(v: Verdict, who: { team: string; opp: string | null; player: string; pts: number }): string {
  const opp = who.opp ?? "their opponent";
  return v.kind === "decided"
    ? `${who.team} beat ${opp} by ${v.margin}. ${who.player}'s play was worth about ${who.pts}, so without it they would have lost.`
    : `${who.team} lost to ${opp} by ${v.margin} with ${who.player} on the bench. The play was worth about ${who.pts}, more than the whole margin.`;
}


export type PointLine = { label: string; pts: number };
export type Breakdown = { target: PointLine[]; qb: PointLine[] | null };

const r2 = (n: number) => Math.round(n * 100) / 100;
export const sumLines = (lines: PointLine[]) => r1(lines.reduce((t, l) => t + l.pts, 0));

/**
 * What a play was worth in the league's scoring, line by line. Yards, receptions, touchdowns and the per-reception size
 * bonuses are counted. Touchdown length bonuses count the biggest one that applies (50 plus, else 40 plus).
 * Approximate: it does not model every setting. Lines that are worth nothing in this league are left out.
 */
export function pointsBreakdown(s: Record<string, number>, p: { type: "pass" | "run"; yards: number; td: boolean }): Breakdown {
  const g = (k: string) => (typeof s[k] === "number" ? s[k] : 0);
  const y = p.yards;
  const tdLen = (pre: string) => (y >= 50 ? g(`${pre}_td_50p`) : y >= 40 ? g(`${pre}_td_40p`) : 0);
  const tdBonusLabel = y >= 50 ? "Bonus for a 50+ yard touchdown" : "Bonus for a 40+ yard touchdown";
  const keep = (lines: PointLine[]) => lines.map((l) => ({ ...l, pts: r2(l.pts) })).filter((l) => l.pts !== 0);
  if (p.type === "run")
    return {
      target: keep([
        { label: `${y} rushing yards at ${g("rush_yd")} a yard`, pts: g("rush_yd") * y },
        { label: "Bonus for a 40+ yard run", pts: y >= 40 ? g("rush_40p") : 0 },
        { label: "Rushing touchdown", pts: p.td ? g("rush_td") : 0 },
        { label: tdBonusLabel, pts: p.td ? tdLen("rush") : 0 },
      ]),
      qb: null,
    };
  const bucket = y < 5 ? ["rec_0_4", "0 to 4"] : y < 10 ? ["rec_5_9", "5 to 9"] : y < 20 ? ["rec_10_19", "10 to 19"] : y < 30 ? ["rec_20_29", "20 to 29"] : y < 40 ? ["rec_30_39", "30 to 39"] : ["rec_40p", "40+"];
  return {
    target: keep([
      { label: "Reception", pts: g("rec") },
      { label: `${y} receiving yards at ${g("rec_yd")} a yard`, pts: g("rec_yd") * y },
      { label: `Bonus for a ${bucket[1]} yard catch`, pts: g(bucket[0]) },
      { label: "Receiving touchdown", pts: p.td ? g("rec_td") : 0 },
      { label: tdBonusLabel, pts: p.td ? tdLen("rec") : 0 },
    ]),
    qb: keep([
      { label: `${y} passing yards at ${g("pass_yd")} a yard`, pts: g("pass_yd") * y },
      { label: "Completion", pts: g("pass_cmp") },
      { label: "Bonus for a 40+ yard pass", pts: y >= 40 ? g("pass_40p") : 0 },
      { label: "Passing touchdown", pts: p.td ? g("pass_td") : 0 },
      { label: tdBonusLabel, pts: p.td ? tdLen("pass") : 0 },
    ]),
  };
}

/** The total worth of a play to the player who made it and to his quarterback (null for a run). */
export function points(s: Record<string, number>, p: { type: "pass" | "run"; yards: number; td: boolean }): { target: number; qb: number | null } {
  const b = pointsBreakdown(s, p);
  return { target: sumLines(b.target), qb: b.qb ? sumLines(b.qb) : null };
}

/**
 * Why a play mattered to one league matchup, as short sentences with the real numbers.
 * `started` is whether the team had the player in its lineup; scores are the final matchup scores.
 */
export function matchupStory(i: { player: string; team: string; opp: string | null; started: boolean; pts: number; myScore: number; oppScore: number }): string[] {
  const opp = i.opp ?? "their opponent";
  const margin = Math.round((i.myScore - i.oppScore) * 100) / 100;
  const abs = Math.abs(margin);
  const share = i.myScore > 0 ? Math.round((i.pts / i.myScore) * 100) : 0;
  const out: string[] = [];
  out.push(
    i.started
      ? `${i.player}'s play was worth about ${i.pts} points, ${share}% of the ${i.myScore.toFixed(2)} ${i.team} scored that week.`
      : `${i.pts} points from this play sat on ${i.team}'s bench. ${i.team} scored ${i.myScore.toFixed(2)} that week.`,
  );
  if (margin === 0) {
    out.push(`The matchup with ${opp} ended in a tie.`);
  } else if (i.started && margin > 0) {
    out.push(
      i.pts >= margin
        ? `${i.team} beat ${opp} ${i.myScore.toFixed(2)} to ${i.oppScore.toFixed(2)}. Without this play they would have scored ${r2(i.myScore - i.pts).toFixed(2)} and ${i.pts > margin ? "lost" : "tied"}. It decided the game, and it cost ${opp} the win.`
        : `${i.team} beat ${opp} ${i.myScore.toFixed(2)} to ${i.oppScore.toFixed(2)}, by ${abs}. The play was a cushion, not the difference: they would have won by ${r2(abs - i.pts)} without it.`,
    );
  } else if (i.started) {
    out.push(`${i.team} still lost to ${opp}, ${i.myScore.toFixed(2)} to ${i.oppScore.toFixed(2)}. Even with this play they finished ${abs} short; without it the gap would have been ${r2(abs + i.pts)}.`);
  } else if (margin > 0) {
    out.push(`${i.team} beat ${opp} by ${abs} anyway, so leaving those points on the bench cost nothing.`);
  } else {
    out.push(
      i.pts > abs
        ? `${i.team} lost to ${opp} by ${abs}. Those bench points were bigger than the gap, so starting him in place of a player who scored nothing would have turned the loss into a win by ${r2(i.pts - abs)}.`
        : `${i.team} lost to ${opp} by ${abs}. The play alone would not have closed the gap: it was ${r2(abs - i.pts)} short.`,
    );
  }
  return out;
}
