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


/**
 * What a play was worth in the league's scoring. Yards, receptions, touchdowns and the per-reception size bonuses are counted.
 * Touchdown length bonuses count the biggest one that applies (50 plus, else 40 plus). Approximate: it does not model every setting.
 */
export function points(s: Record<string, number>, p: { type: "pass" | "run"; yards: number; td: boolean }): { target: number; qb: number | null } {
  const g = (k: string) => (typeof s[k] === "number" ? s[k] : 0);
  const y = p.yards;
  const tdLen = (pre: string) => (y >= 50 ? g(`${pre}_td_50p`) : y >= 40 ? g(`${pre}_td_40p`) : 0);
  if (p.type === "run") return { target: r1(g("rush_yd") * y + (y >= 40 ? g("rush_40p") : 0) + (p.td ? g("rush_td") + tdLen("rush") : 0)), qb: null };
  const bucket = y < 5 ? "rec_0_4" : y < 10 ? "rec_5_9" : y < 20 ? "rec_10_19" : y < 30 ? "rec_20_29" : y < 40 ? "rec_30_39" : "rec_40p";
  return {
    target: r1(g("rec") + g("rec_yd") * y + g(bucket) + (p.td ? g("rec_td") + tdLen("rec") : 0)),
    qb: r1(g("pass_yd") * y + g("pass_cmp") + (y >= 40 ? g("pass_40p") : 0) + (p.td ? g("pass_td") + tdLen("pass") : 0)),
  };
}
