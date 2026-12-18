// The league's analysis pages, grouped into hubs. Each tab is one page that used to live at its own address.
import type { Hub } from "./types";
import { plain, yearly } from "./types";
import * as luck from "../_views/luck";
import * as skill_vs_luck from "../_views/skill-vs-luck";
import * as schedule_heatmap from "../_views/schedule-heatmap";
import * as consistency from "../_views/consistency";
import * as clutch from "../_views/clutch";
import * as hot_hand from "../_views/hot-hand";
import * as jinx from "../_views/jinx";
import * as playoff_odds from "../_views/playoff-odds";
import * as power_rankings from "../_views/power-rankings";
import * as title_formula from "../_views/title-formula";
import * as playoff_path from "../_views/playoff-path";
import * as scenarios from "../_views/scenarios";
import * as draft_lab from "../_views/draft-lab";
import * as redraft from "../_views/redraft";
import * as draft_dna from "../_views/draft-dna";
import * as draft_receipts from "../_views/draft-receipts";
import * as round_value from "../_views/round-value";
import * as draft_day from "../_views/draft-day";
import * as keepers from "../_views/keepers";
import * as trades from "../_views/trades";
import * as trade_market from "../_views/trade-market";
import * as trade_deadline from "../_views/trade-deadline";
import * as trade_psychology from "../_views/trade-psychology";
import * as analyzer from "../_views/analyzer";
import * as history_check from "../_views/history-check";
import * as lineups from "../_views/lineups";
import * as lineup_lab from "../_views/lineup-lab";
import * as start_sit from "../_views/start-sit";
import * as regret from "../_views/regret";
import * as roster_stock from "../_views/roster-stock";
import * as waivers from "../_views/waivers";
import * as waiver_instincts from "../_views/waiver-instincts";
import * as waiver_radar from "../_views/waiver-radar";
import * as panic_meter from "../_views/panic-meter";
import * as regression from "../_views/regression";
import * as churn from "../_views/churn";
import * as best_ever from "../_views/best-ever";
import * as goat from "../_views/goat";
import * as hall_of_fame from "../_views/hall-of-fame";
import * as hall_of_shame from "../_views/hall-of-shame";
import * as eras from "../_views/eras";
import * as arcs from "../_views/arcs";
import * as droughts from "../_views/droughts";
import * as timeline from "../_views/timeline";
import * as milestones from "../_views/milestones";
import * as achievements from "../_views/achievements";
import * as rivalries from "../_views/rivalries";
import * as rivalry_heat from "../_views/rivalry-heat";
import * as matchup_dna from "../_views/matchup-dna";
import * as compare from "../_views/compare";

export const luck_and_skill_hub: Hub = {
  slug: "luck-and-skill",
  title: "Luck and skill",
  sub: "Was it skill, luck, or just the schedule? Every way we measure it.",
  tabs: [
    yearly("luck", "Luck and schedule", "Luck, and what each record would look like on other schedules.", luck),
    plain("skill-vs-luck", "Skill vs luck", "Wins earned versus wins gifted by the schedule.", skill_vs_luck),
    yearly("schedule-heatmap", "Schedule heatmap", "Every team's record on every other team's schedule.", schedule_heatmap),
    plain("consistency", "Consistency", "Floors, ceilings, boom weeks and bust weeks.", consistency),
    plain("clutch", "Clutch index", "Who wins the close and high-stakes games, and who does not.", clutch),
    plain("hot-hand", "Hot hand test", "Does a big week predict another one? Tested against shuffled seasons.", hot_hand),
    plain("jinx", "Jinx index", "Do opponents play up against you? Plus every buzzsaw loss.", jinx),
  ],
};

export const title_odds_hub: Hub = {
  slug: "title-odds",
  title: "Title odds",
  sub: "Who is going to win it all, and what has to happen.",
  tabs: [
    plain("playoff-odds", "Title odds", "The bracket simulated 20,000 times.", playoff_odds),
    yearly("power-rankings", "Power rankings", "Who is really the best team right now.", power_rankings),
    plain("title-formula", "Title formula", "How champions built their lineups, rosters and drafts.", title_formula),
    plain("playoff-path", "Playoff path", "What each team needs to win the title, step by step.", playoff_path),
    plain("scenarios", "Playoff scenarios", "Click who wins each game and see how likely that path is.", scenarios),
  ],
};

export const drafts_hub: Hub = {
  slug: "drafts",
  title: "Drafts",
  sub: "Draft grades, hindsight, and the tools for draft day.",
  tabs: [
    yearly("draft-lab", "Draft lab", "Draft value pick by pick.", draft_lab),
    yearly("redraft", "Re-draft", "Redo the draft with hindsight and see who would have gone where.", redraft),
    plain("draft-dna", "Draft DNA", "Each manager's drafting fingerprint and draft twin.", draft_dna),
    yearly("draft-receipts", "Draft receipts", "The boldest picks and how they aged.", draft_receipts),
    plain("round-value", "Round value", "What each draft round returns at QB, RB, WR and TE.", round_value),
    plain("draft-day", "Draft day", "Mock draft against bots plus a keeper helper.", draft_day),
    plain("keepers", "Keeper values", "Every rostered player's keeper value, ranked.", keepers),
  ],
};

export const trade_center_hub: Hub = {
  slug: "trade-center",
  title: "Trade center",
  sub: "Every trade, who won it, and tools to test your next one.",
  tabs: [
    plain("trades", "Trade ledger", "Every trade and who won it.", trades),
    plain("trade-market", "Trade market", "What the league pays for each position in a trade.", trade_market),
    yearly("trade-deadline", "Trade deadline", "Who bought and who sold at each deadline, and how it worked out.", trade_deadline),
    plain("trade-psychology", "Trade psychology", "Sharks, suckers and the trade network.", trade_psychology),
    plain("analyzer", "Trade analyzer", "Weigh a trade idea and see how each lineup changes.", analyzer),
    plain("history-check", "History check", "See how the most similar past trades turned out.", history_check),
  ],
};

export const lineup_center_hub: Hub = {
  slug: "lineup-center",
  title: "Lineup center",
  sub: "How close managers got to the best lineup, and the tools to replay it.",
  tabs: [
    yearly("lineups", "Lineup efficiency", "How close each manager got to the best possible lineup.", lineups),
    yearly("lineup-lab", "Lineup lab", "Change any past lineup and see if the result flips.", lineup_lab),
    yearly("start-sit", "Start/sit hit rate", "How often each manager started the right player.", start_sit),
    yearly("regret", "Regret machine", "Losses that a better lineup would have won.", regret),
    yearly("roster-stock", "Roster stock", "Each team's lineup strength week by week.", roster_stock),
  ],
};

export const waiver_center_hub: Hub = {
  slug: "waiver-center",
  title: "Waiver center",
  sub: "Pickups, drops, and who is due to heat up or cool off.",
  tabs: [
    plain("waivers", "Waiver value", "The best waiver pickups.", waivers),
    plain("waiver-instincts", "Waiver instincts", "Who grabs breakouts first and who misses them.", waiver_instincts),
    plain("waiver-radar", "Waiver radar", "Free agents worth a look.", waiver_radar),
    plain("panic-meter", "Panic meter", "Drops that boomed and starters held too long.", panic_meter),
    plain("regression", "Regression radar", "Players due to heat up or cool off.", regression),
    plain("churn", "Roster churn", "Do busy managers win more? Moves, turnover and all-play.", churn),
  ],
};

export const league_history_hub: Hub = {
  slug: "league-history",
  title: "League history",
  sub: "The league's story: the best, the worst, the eras, and the badges.",
  tabs: [
    plain("best-ever", "Best ever", "The top seasons, weeks and players in league history.", best_ever),
    plain("goat", "GOAT ranking", "Every manager ranked on a points system for titles and wins.", goat),
    plain("hall-of-fame", "Hall of fame", "Induction classes with speeches written from career numbers.", hall_of_fame),
    plain("hall-of-shame", "Hall of shame", "The worst weeks, losses and decisions on record.", hall_of_shame),
    plain("eras", "Eras", "League history split into chapters by who ran the league.", eras),
    plain("arcs", "Season arcs", "Comebacks, collapses and Cinderellas.", arcs),
    plain("droughts", "Droughts", "How long everyone has waited for a title, and the near misses.", droughts),
    plain("timeline", "Timeline", "Every season's big moments in order.", timeline),
    plain("milestones", "Milestones", "Career marks reached and coming up.", milestones),
    plain("achievements", "Achievements", "Badges handed out automatically from league history.", achievements),
  ],
};

export const rivalry_center_hub: Hub = {
  slug: "rivalry-center",
  title: "Rivalry center",
  sub: "Head-to-head records, rivalry heat, and manager matchups.",
  tabs: [
    plain("rivalries", "Rivalries", "Head-to-head records for every pair of managers.", rivalries),
    plain("rivalry-heat", "Rivalry heat", "Every rivalry scored 0 to 100, with a map of the hottest.", rivalry_heat),
    plain("matchup-dna", "Matchup DNA", "What decides each manager's head-to-head results.", matchup_dna),
    plain("compare", "Compare managers", "Pick any two managers and jump to their full head-to-head page.", compare),
  ],
};

export const HUBS: Hub[] = [luck_and_skill_hub, title_odds_hub, drafts_hub, trade_center_hub, lineup_center_hub, waiver_center_hub, league_history_hub, rivalry_center_hub];
