import { PageTitle, Plain } from "@/components/ui";
import { wave3Terms } from "@/lib/meta";

const base: [string, string][] = [
  ["Points for / points against", "Points for is the total your team has scored. Points against is the total your opponents have scored against you."],
  ["Record", "Wins, losses and ties. In seasons with a median game, you can win or lose twice in one week: once against your opponent and once against the league's middle score."],
  ["Median game", "A bonus game where you win if your score beats the middle score of all teams that week. It rewards scoring well even when you draw a hot opponent."],
  ["All-play", "A thought experiment where every team plays every other team each week. Your all-play percentage is how often your score would have won. It is the cleanest read on team strength."],
  ["Luck", "Wins you got minus wins your scores should have earned. Positive means a friendly schedule, negative means an unfriendly one."],
  ["Per week", "Your average score in a regular-season week."],
  ["Consistency", "How much a team's weekly score swings around its own average. Small swings are steady. Big swings are boom-or-bust."],
  ["Head-to-head", "Only games where two teams were matched against each other. Median games are not counted."],
  ["Playoff cutoff", "The line in the standings. Teams above it make the playoffs, teams below it are done."],
  ["Runner-up", "The team that reached the championship game and lost."],
  ["Waiver claim", "A request for a free player that is processed in priority order, not first come first served."],
  ["Free-agent add", "Picking up a free player right away."],
  ["Streak", "A run of wins or losses in a row. Streaks carry across seasons here."],
  ["Blowout", "A game won by a huge margin."],
  ["Power ranking", "A rating of how strong a team is right now. It blends how often a team would beat everyone, its last four weeks of scoring, and its win rate."],
  ["Elo rating", "A chess-style score. Everyone starts at 1500. Beating strong opponents raises it more, losing to weak ones lowers it more."],
  ["Schedule swap", "What a team's record would have been if it had played someone else's opponents all year."],
  ["Lineup efficiency", "Your actual starting-lineup points divided by the best lineup you could have set from your own players. 100% is perfect."],
  ["Left on bench", "Points between the best possible lineup and the lineup that was actually started."],
  ["Draft value", "A pick's season points minus what the picks around that spot usually scored. Positive means a good pick."],
  ["Title odds", "The chance a team wins the title, from simulating the rest of the playoffs thousands of times."],
  ["ADP", "Average draft position. Where a player typically gets picked across thousands of drafts. Taking him earlier is a reach, later is a value."],
  ["Reach / value", "A reach is picking a player earlier than the market would. A value is picking him later."],
  ["Expected points", "Points a player should have scored from his targets, carries or pass attempts if each one turned into the league-average result. It is our own simple model."],
  ["Over / under", "Actual points minus expected points per game. Over means he is scoring more than his chances justify and may cool off. Under means he may heat up."],
  ["Sell-high / buy-low", "Sell-high: trade a player who is scoring above his usage. Buy-low: trade for a player scoring below it."],
  ["Target share", "The percentage of his team's pass attempts that go to a player."],
  ["Snap share", "The percentage of the team's offensive plays a player is on the field for."],
  ["Recap", "A short written summary of a finished week, built automatically from the real scores and lineups."],
  ["Bad beat", "Scoring a lot and still losing because the opponent scored more."],
  ["Lineup regret", "The week a manager left the most points on the bench."],
  ["Badge", "An achievement handed out automatically from league history, such as Sniper (won by under a point) or Paper tiger (most points, no playoffs)."],
  ["Yearbook", "A one-page summary of a season with the champion, awards, moments, and final standings."],
  ["GOAT score", "A points system for ranking managers: 25 per title, 10 per runner-up, 4 per playoff trip, plus bonuses for win rate and Elo."],
  ["Feud meter", "A 0 to 100 score for a rivalry. It rises when two managers play a lot and their games are close."],
  ["Time machine", "A slider that shows the standings as they were at the end of any week."],
  ["Points above replacement", "How many more points a player scores than a free agent at the same position would. Bigger is more valuable."],
  ["Defense vs position", "How many fantasy points an NFL defense allows to a position per game. Easier matchups are green."],
  ["Keeper bargain", "The round a player was drafted in minus the round his points say he is worth. A big positive number means a great keeper."],
  ["Net points (trades)", "Points a manager's incoming players scored, minus points the outgoing players scored, from the trade week to season's end."],
  ["Archetype", "The label for a manager's standout habit compared with the rest of the league, such as Trade shark or Waiver wire addict."],
  ["Draft reach", "How many picks earlier than the market's ADP a manager takes players, on average."],
  ["Draft DNA", "The share of each position a manager takes in rounds 1 to 3, 4 to 8, and 9 and later."],
  ["Draft twin", "The other manager whose draft position mix is closest to yours, shown as a percent."],
  ["Rarity", "A manager card's tier from the GOAT ranking: legendary is rank 1, epic ranks 2 and 3, rare ranks 4 to 7, common the rest."],
  ["Signature player", "The player who scored the most points in a manager's starting lineup."],
  ["Clutch index", "Actual wins minus the wins your scoring should have earned in close, playoff, and elimination games."],
  ["Expected win rate", "The share of the league your score would have beaten that week."],
  ["Earned wins", "Your average wins across 5,000 replays of the season with shuffled schedules."],
  ["Gifted wins", "Actual wins minus earned wins. Positive means the schedule was kind."],
  ["Floor / ceiling", "Your 25th and 75th percentile weeks. A quarter of your weeks were worse than the floor, a quarter better than the ceiling."],
  ["Volatility", "How far weekly scores swing from their average. Bigger means more boom or bust."],
  ["Boom week / bust week", "A score in the league's top 3 or bottom 3 that week."],
  ["Drama score", "A 0 to 100 rating of a game from how close it was, combined points, playoff stakes, upsets, and rivalry history."],
  ["Adjusted score", "A score divided by its season's average and multiplied by the all-time average, so different years compare fairly."],
  ["Comeback / collapse", "The comeback is the playoff team that was lowest after week 4. The collapse is the best team after week 4 that still missed the playoffs."],
  ["Cinderella", "A bottom-half playoff seed that won at least one playoff game."],
  ["Wire to wire / pacesetter", "Wire to wire means first place in every weekly standing. A pacesetter led at least half the weeks."],
  ["Dynasty window", "Two or more seasons in a row reaching the semifinals."],
  ["Heat score", "A 0 to 100 rivalry rating built from games played, closeness, playoff meetings, trades, and how even the record is."],
  ["Era", "Back-to-back seasons owned by the same manager on titles, points, Elo, and top seed."],
  ["Drought", "Finished seasons since a manager last won a title, made the playoffs, or won a playoff game."],
  ["Hall of fame points", "10 per title, 5 per runner-up, 3 per top seed, 2 per playoff trip, 1 per winning season. 20 points and 3 finished seasons gets you in."],
  ["Trap game / upset alert", "A trap game is a favorite whose recent scoring is trending down. An upset alert is an underdog in better recent form than the favorite."],
  ["Win chance", "The odds from a simple model of each team's average score and how much it swings week to week."],
  ["Choke of the week", "The biggest favorite who lost, or the biggest drop below a team's own average in a loss."],
  ["Bench blunder", "Points left on the bench in a loss. The weekly award goes to whoever left the most."],
  ["Unluckiest loss / luckiest win", "The highest score that still lost, and the lowest score that still won."],
  ["Waiver hero / top dog", "The best-scoring starter picked up earlier that season, and the week's high score."],
  ["Trade edge", "Half the gap between the points one side of a trade received and the points the other side received, counted to the end of that season."],
  ["Shark score / sucker score", "The share of a manager's decided trades that they won, or lost."],
  ["Lift", "A pickup's points a week in the 4 weeks after the add minus the 4 weeks before."],
  ["Regretted drop", "A dropped QB, RB, WR or TE who scored 40 or more points (70 for a QB) in the next 4 weeks."],
  ["Held too long", "The same player started 3 or more weeks in a row at 5 points or fewer a week (8 or fewer for a QB)."],
  ["Panic score", "2 points per regretted drop plus 1 per held-too-long streak."],
  ["Told you so / yikes", "A draft pick who finished top 12 at his position, or 25th or worse."],
  ["Regret loss", "A loss where a legal lineup from the same roster would have won."],
  ["Parallel league", "A replay of past seasons with the real weekly scores but different rules, such as more playoff teams or no median game."],
  ["Title chance", "The odds a team wins every game left on its path to the title."],
  ["Keepsake book", "A printable book of one season, with one page per section and per manager."],
  ["Time capsule", "Picks made before a season for champion, last place, and top scorer, scored once the season ends."],
];

const known = new Set(base.map(([k]) => k.toLowerCase()));
const terms: [string, string][] = [...base, ...wave3Terms().filter(([k]) => !known.has(k.toLowerCase()))];

export const metadata = { title: "Glossary" };

export default function Glossary() {
  return (
    <>
      <PageTitle title="Glossary" sub="Every stat on the site, in plain words." />
      <Plain>
        <p>If a number or a word on any page does not make sense, look it up here. Each page also has a short plain-English note near the top.</p>
      </Plain>
      <dl className="mt-6 grid gap-3 sm:grid-cols-2">
        {terms.map(([k, v]) => (
          <div key={k} className="rounded-md border border-chalk/10 bg-pitch/60 p-4">
            <dt className="font-semibold text-bulb">{k}</dt>
            <dd className="mt-1 leading-relaxed text-chalk/90">{v}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
