# Plainfield Fantasy: handoff notes

A website for the Plainfield Fantasy football league (Sleeper, 12 teams, 2022 to 2026). Built across five phases plus two polish passes and two feature waves. **Not deployed. Local git only (no remote).** Read this file, then continue with: more polish, then deploy.

## The league
- Current Sleeper league id: `1387654482015293440` (2026). History follows `previous_league_id` back to 2022.
- 12 teams, 6 make the playoffs, PPR, 4-pt passing TDs, roster QB/2RB/2WR/TE/2FLEX/K, 1 keeper, trade deadline week 12.
- 2023+ seasons have a bonus "median game" each week (28 games a season). 2022 does not.
- The owner of this project is the manager `kinderrrrrrrr` (team THE WASHINGTON MONUMENT, roster 9, owner id 869661286601011200).
- Champions: 2022 Floros16, 2023 kinderrrrrrrr, 2024 Eliapis, 2025 KillaKelce. 2026 playoffs were in progress (week 15).

## Stack
Next.js 16 (App Router) + React 19 + Tailwind 4 + TypeScript. Fonts: `@fontsource-variable/big-shoulders-display` and `hanken-grotesk`. No chart library: charts are hand-written SVG in `components/charts.tsx`. Pages are static, built from two data files.

## Commands
```bash
npm install
npm run dev                     # local dev
npx next build --webpack        # production build (see sandbox note)
npm run start -- -p 3100        # serve the build
npm run fetch-data              # refresh Sleeper data -> data/snapshot.json (add --fresh for newest season)
npm run fetch-nfl               # refresh NFL data + ADP -> data/nfl.json (add --fresh to re-download)
```
Sandbox note: in the original sandboxed session Turbopack could not bind a local port, so builds used `--webpack`. On a normal machine plain `npm run build` should work (unverified). Also in that sandbox, npm needed `npm_config_cache=$TMPDIR/npmcache` and Node's `fetch` could not reach the network, so both fetch scripts shell out to `curl`.

## Data
- `data/snapshot.json`: all seasons from Sleeper's public API (no key; browser CORS works): league, users, rosters, weekly matchups (with per-player points), transactions, drafts, brackets, NFL state, trimmed player table.
- `data/nfl.json`: nflverse 2026 weekly player stats (QB/RB/WR/TE), snap counts, latest injury lines, Sleeper-to-gsis id map (DynastyProcess table), and Fantasy Football Calculator ADP 2022 to 2026 (PPR, 12 teams). Attribution to nflverse and FFC is in the footer and Analytics page.
- `data/.cache/` and `data/nfl/*.csv` are raw downloads (gitignored). `data/*.json` must be committed for deploys.
- Both JSON files are static snapshots. Refreshing them and rebuilding is how the site updates. `.github/workflows/refresh.yml` does that hourly on game days **but is untested** and needs a GitHub repo.

## Code map
- `lib/league.ts`: core model (seasons, teams, games, brackets, moves, head-to-head). `lib/stats.ts`: careers, records, streaks, rivalries.
- `lib/analytics.ts`: lineup efficiency, power rankings, Elo, schedule swap, title-odds simulation, draft lab (value + position-adjusted value), trades, waiver pickups.
- `lib/nfl.ts`: usage and expected points (own OLS model), regression radar, waiver radar, roster usage, ADP vs draft.
- `lib/stories.ts`: weekly recaps and awards (template-written), badges, yearbook, hall of shame.
- `lib/lists.ts`: player index, best-ever lists, GOAT, milestones, timeline, rivalry pair history. `lib/series.ts`: chart series, time machine, Elo history, what-if scoring, previews, roster strength, defense vs position, Wrapped. `lib/tools.ts`: trade analyzer, keeper, scenario data. `lib/exports.ts`: CSV/JSON tables.
- `app/`: one folder per route. `components/`: shared UI (`ui.tsx` has `Plain`, `PageTitle`, `Section`, `Chip`, `YearTabs`), charts, and client tools (TimeMachine, PointsRace, TradeAnalyzer, MockDraft, ScenarioBracket, LiveBoard, CommandPalette, TvDeck, etc.).
- `proxy.ts` + `app/unlock` + `app/api/unlock`: optional league password.

## What exists (routes)
Home (live-week scoreboard, bracket, standings), standings, teams and manager pages (+ season pages), trophy room, records, rivalries (+ pair pages), transactions; analytics (power rankings, title odds, luck/schedule swap, lineup efficiency, draft lab, trade ledger, waiver value, charts, time machine); NFL (regression radar, waiver radar, roster strength, defense vs position, previews); tools (trade analyzer, mock draft + keeper helper, playoff scenarios, what-if scoring, compare); stories (recaps, achievements, hall of shame, yearbook, Wrapped, best ever, GOAT, timeline, milestones, players); live scores, TV mode, Cmd+K search, share-card images (`/og/...`), downloads, calendar `.ics`, installable manifest.

## Feature wave 2 (December 16, 2026)
About 40 new routes, all static and built from the same two data files. `lib/sitemap.ts` is the single list behind the More menu, `/explore` and search: add new pages there.
- Identity (`lib/identity.ts`): `/personalities`, `/draft-dna`, `/cards` + `/cards/[id]` + `/og/card/[id]`, `/lore/[id]`, `/quiz`.
- Game insights (`lib/insights.ts`): `/clutch`, `/skill-vs-luck` (5,000 seeded schedule shuffles per season), `/consistency`, `/greatest-games` + replay cards, `/inflation`, `/schedule-heatmap/[year]`.
- Moves (`lib/moves.ts`): `/trade-psychology`, `/waiver-instincts`, `/panic-meter`, `/draft-receipts[/year]`, `/tools/trade-history`, `/tools/keepers`. Missed-pickup and unrostered-week numbers only exist for 2026 (Sleeper has no points for unrostered players in older seasons).
- Stories (`lib/narrative.ts`): `/arcs`, `/rivalry-heat`, `/eras`, `/droughts`, `/hall-of-fame`, `/forecast`.
- Labs (`lib/labs.ts`, `components/LabCore.tsx`): `/regret/[year]`, `/lineup-lab/[year]`, `/parallel` (default settings reproduce every real champion), `/tools/playoff-path`. Scoring format cannot be toggled in `/parallel` because player stats only cover 2026.
- Awards (`lib/awards.ts`): `/awards/[year]`, `/awards/[year]/ceremony`, `/trailers` + `/trailers/[year]/[week]` + `/og/trailer/...`.
- Keepsakes (`lib/keepsake.ts`): `/keepsake/[year]` (printable book, Save as PDF), `/print` (newsletters per week, champion certificates), `/poster/[year]`, `/reel/[year]`, `/time-capsule` (reads `data/predictions.json`, an empty template: fill it in before a season, then rebuild).
- Thresholds and weights each page uses are stated in its "In plain English" blurb and in the glossary.
- Review fixes: `rosterWeeks()` now skips Sleeper's post-season week 18 (no league games), and `isLeagueGame()` / `isPlacement()` in `lib/league.ts` keep third and fifth place games out of playoff, clutch, award and regret stats. Known limit: Sleeper's weekly player lists include IR players and do not say who was on IR that week, so best-lineup math can in rare cases use a player who was on IR.

## Feature wave 3 (December 16, 2026)
21 features, all static. The project is now a local git repo: `main` holds the wave 2 baseline, `wave3` holds this wave (not pushed anywhere). Each feature's menu link and glossary terms live in `lib/meta/<feature>.ts`; `lib/meta/index.ts` gathers them for `lib/sitemap.ts` (two new groups, "Party and places" and "Advanced analytics") and the glossary. A new feature adds its own meta file and one line in `lib/meta/index.ts`.
- Party modes: `/tournament` (`lib/party.ts`, `lib/party-sim.ts`, era-adjusted real weekly scores, 64-spot bracket, 10,000-run odds, client reveal), `/redraft/[year]` (hindsight value = points above the R-th best rostered player at the position), manager bots in `/tools/draft-day` (`lib/bots.ts`, from draft DNA; reach sets how deep a bot looks down the board).
- Places: `/stadium`, `/museum` + `/museum/[year]`, `/fight-night` + `/fight-night/[a]/[b]` (87 bouts), `/gazette` + `/gazette/[year]/[week]` (82 editions; weather uses no data after the edition's week).
- Analytics: `/war` + `/war/[year]`, `/wpa/[year]`, `/start-sit/[year]` (`lib/value.ts`, `lib/models.ts`); `/trade-market`, `/trade-deadline/[year]` (`lib/market.ts`); `/title-formula`, `/round-value` (`lib/formula.ts`); `/churn`; `/jinx`, `/hot-hand` (`lib/gamelab.ts`, 2,000 seeded shuffles); `/matchup-dna`; `/roster-stock/[year]`, `/comps` (`lib/stock.ts`); `/report-card` (`lib/models.ts`).
- Findings worth knowing: the report card grades the site's matchup win-chance model an F (50.6% of favorites won over 350 games, Brier 0.277); a plain "higher points per game so far" rule does no better (49.7%, checked independently). No hot hand shows up in any test. No draft pick has ever been traded.
- Fixes made along the way: the ADP board labels kickers "PK", so the mock draft's generic bots ignored the no-kicker-before-round-12 rule and the K filter showed nothing; the draft-day page now maps PK to K.
- Build note: in this sandbox the webpack persistent cache crashes the second build ("WasmHash ... reading 'length'"). Run `rm -rf .next/cache/webpack` before `npx next build --webpack`. `node .scratch/linkcheck.mjs`-style link checks walk `.next/server/app/**/*.html`.

## Polish pass (December 17, 2026, branch `polish-tools`)
- Team pages: "Player notes, verified" from Muffed (muffed.ai) via its Sleeper roster tool, saved in `data/muffed.json` (as of 2026-12-17; mostly 2025 NFL figures). Sentences and the per-roster citation are verbatim, as Muffed requires; `lib/muffed.ts` rebuilds the citation's counts. Refreshing means calling Muffed's `sleeper_roster_stories` for each manager again; there is no script.
- Charts: every chart in `components/charts.tsx` has a "Show data" table (`ChartTable`).
- Transactions: `/transactions/[year]` is an overview (counts, week links, every trade); details live on `/transactions/[year]/[week]`. Season pages went from about 605 KB to 55 KB.
- Fixes: `/api/unlock` resolved `next=/\evil.com` to another site (open redirect); now it keeps only same-origin paths. `a { ... }` in `globals.css` was unlayered and beat every `text-bulb underline` link; it now sits in `@layer base`.
- `/projections`: SmartDraftBoard week 16 PPR projections (QB/RB/WR/TE) saved in `data/sdb-week.json` (as of 2026-12-24), with each player's Plainfield owner matched by name to the Muffed roster snapshot. Static: refresh by pulling SmartDraftBoard `rankings` again. Its K/DEF streaming picks were unavailable for week 16.
- League banner `public/league-banner.png` (made in Canva, design DAHeAlyql6E) sits at the top of the trophy room. It names champions through 2025 and says "2026 playoffs underway": re-export it from Canva after the final.
- `/install` explains adding the site to a phone or computer (it is an installable web app, not an App Store app) and shows a one-tap Install button where the browser offers one (Chrome/Edge); footer and More menu link to it. Install button untested on a real phone.
- Weekly projections refresh: scheduled Claude task `plainfield-weekly-projections` (Wednesdays about 8 AM local, runs only while the Claude app is open) refreshes `data/sdb-week.json` and `data/muffed.json`, validates with `scripts/check-projections.mjs`, builds, and commits on a local branch. It never pushes; the owner approves the push. GitHub Actions cannot do this because the data comes from Claude connectors.
- Last build: 1,562 static pages, 0 broken internal links.

## Alerts, step 1 (December 17, 2026, commit 79b8f26)
- Pick your team, no password: `components/useMyTeam.ts` saves a Sleeper owner id in `localStorage` (`pf_my_team`). It is a preference, not a login; the id is checked to be digits only before it reaches any CSS.
- `MyTeamChip` (header), `MyTeamStyle` (amber highlight on every `a[href="/teams/<id>"]`; add `data-plain` to a link to opt out), `/me` (`MyTeamView`), `/whats-new` (`WhatsNewFeed`). Data comes from `lib/feed.ts` at build time (`buildFeed`, `teamCards`), so it is only as fresh as the last data refresh.
- Links and glossary terms: `lib/meta/myteam.ts`.
- Research on live data, delivery and hosting for the next steps: `LIVE-DATA-RESEARCH.md`. Step 2 (push for league events) and step 3 (live player alerts) wait on the owner's decisions listed there.
- Build note: a second `next build` while another `next dev` runs in this folder clobbers `.next`; this step was built in a copy of the folder.

## Alerts, step 2 (December 17, 2026; live, commit 79b8f26)
- Web push for league events through one Supabase edge function, `supabase/functions/alerts` (deploy with JWT verification off; it does its own checks).
  - `POST .../alerts/api` (website): `config` (public push key), `save`, `get`, `remove`, `test`. Accepts only the site's origins and real push services (FCM, Apple, Mozilla, Windows). Changing or removing a sign-up needs its browser's auth secret. Cap of 300 sign-ups.
  - `POST .../alerts/tick` (pg_cron, every minute, `supabase/cron.sql`): reads Sleeper and `status.json`, finds events, sends. Checks a random `x-alerts-cron` secret generated inside the database.
- Pure logic and copy: `supabase/functions/alerts/logic.ts`. Tests: `node --test tests/alerts.test.ts` (11 tests, Node 22+ for type stripping).
- Database: private `alerts` schema (not exposed through the Supabase API) in `supabase/migrations/20261217000000_alerts.sql`. The web push keys are created by the function on first use and stored in `alerts.config`; nobody types or sees them.
- Events: trades and waiver claims, matchup finals (all NFL games of the week complete per Sleeper's schedule), close games late (every starter's game started, one still going, within 10), lineup reminders (11:40 am Eastern on game days: empty spot, bye, or starter Out, Doubtful, IR, PUP or suspended), playoff clinch or elimination (conservative, ties count against), champion, records (seeded through 2026 week 14), recap ready (`status.json` latest week went up).
- First run sends nothing: it marks everything already true as sent, so nobody gets old news.
- Site: `/alerts` (`components/AlertsPanel.tsx`), `public/sw.js`, `app/status.json`. `proxy.ts` leaves `sw.js` and `status.json` outside the password gate. `lib/alerts-client.ts` holds the function URL; empty means the page says alerts are not on yet.
- Live: Supabase project `plainfield-alerts` (ref `ejhsivpivizilkipexfq`, us-east-1, free plan, created 2026-12-17). Migration applied, function `alerts` version 2 deployed, pg_cron job 1 runs every minute. First run marked 9 existing waiver claims as sent; `recapWeek` set to 14 so the week 14 recap is not announced late.
- Checked live: origin checks (403 without the site origin), CORS preflight, save, get, a hijack attempt with the wrong auth (403), a non-push-service endpoint (400), the test push (Google answered 410 for a fake device, so encryption and signing work under Deno), the one-a-minute test limit (429), remove, and two ticks (200). Not yet checked: a push reaching a real phone, and any event firing live.
- Each season: update `LEAGUE_ID` in the function and reseed records if wanted.
- Free plan projects pause after a week of low activity; the per-minute database queries should count as activity, unconfirmed. Supabase emails the owner a week before pausing.

## Alerts, step 3 on Sleeper (December 17, 2026; function version 3 live, site pushed)
- New types in `supabase/functions/alerts/logic.ts`: `points` (a starter's new points, per owner, about once a minute; off by default in the UI), `bigplay` (a starter adds `BIG_PLAY` = 12 or more in one update; league-wide; an owner who also has `points` gets only the points update via `coveredBy`), `injury` (status change for a rostered player; daily because Sleeper's player table is fetched once a day).
- State: `alerts.state` keys `pts` (each starter's points last run) and `injury`. First run of a week, and first run ever, only take a baseline. Nothing is sent once every NFL game of the week is complete (stat corrections). Teams with no matchup (eliminated) get no points alerts: roster 1 has `matchup_id: null` in week 15.
- Sleeper gives points, not plays, so big plays are detected by size, not by distance or type. Real play names need a paid feed (see `LIVE-DATA-RESEARCH.md` section 6); a MySportsFeeds quote request was drafted and is not sent.
- Tests: 17 in `tests/alerts.test.ts`. The finished-week guard is pinned (the test fails without it). Smoke-tested detection on live Sleeper data (baseline, 184 injuries tracked, no events); a simulated update could not be shown on a real roster because the one I picked had no matchup.
- Deployed: function `alerts` version 3. After deploy, ticks returned 200 with the new `pts` (8 rosters) and `injury` (184 players) baselines and sent nothing. Not yet seen live: an actual points or big-play alert, which needs a game in progress and a subscriber with those types on.

## Alerts, batches 1 and 2 (December 17, 2026; LIVE, commit e22ad31, function version 4)
- Batch 1: points alerts default on for new sign-ups; the points key is a hash of each changed player's new total (the old key used the matchup total, so two different updates could share it); only gains alert (a score going down moves the baseline quietly); one points update per team per 3 minutes (`POINTS_GAP_MS`), changes in between carry over, a big play skips the wait.
- Batch 2, watch list: new `watch` category (max 25 players per device, `MAX_WATCH`). `AlertEvent.audience: "watchers"` reaches only devices that watch one of `ev.players`; "only my team" does not apply. Points for any watched player on a league roster (bench and rivals too; gains under `WATCH_MIN` = 1 pile up; same 3 minute gap and big-play bypass, per player). Injury changes for any watched player, rostered or not. A watched starter's alert is skipped for their owner if the owner has `points` (or `injury`); a big play by a watched player reaches a device with `watch` on through the watch list instead of the league `bigplay`.
- Free agents who never were on a league roster are not in the picker (`lib/watch-players.ts` reads `data/snapshot.json`) and have no points (Sleeper's matchup feed only has rostered players). Injury alerts for them would work if they were listed.
- To ship, in this order, each needs the owner's yes: apply `supabase/migrations/20261218000000_watch_list.sql`, deploy function `alerts` (JWT verification off), then push the site. Deploying the function before the migration breaks saves and every tick (unknown column).
- Tests: `node --test tests/alerts.test.ts` (27).

## Alerts, batch 3 (December 17, 2026; LIVE, commit e22ad31, function version 4)
- Big plays are position-aware (`BIG_PLAY_BY_POS`: QB 12, RB/WR/TE 10, K 6, DEF 8; 12 when the position is unknown). The same size decides which update skips the 3 minute points wait and which watch-list alert reads "Big play".
- New category `opponent` (`OPP_MIN` = 6): a starter on your opponent's team adds 6 or more in one update, told to the other manager. Skipped if the same play is a league big play and you have `bigplay` on.
- New category `swing`, both managers in a matchup only: a lead change (`LEAD_MIN` = 2 points, 5 minute wait per matchup) and an odds change (someone becomes a clear favorite, 15 minute wait). The first look at a matchup in a week is a baseline. If a lead change goes out, the odds alert for that tick is skipped.
- The win chance (`winProb`) is a rough guess: the score plus a typical-week average by position for each starter whose NFL game is not over, a live game counted as half left (Sleeper has no clock), normal approximation. It is not a projection and is worded as a guess. Better inputs (projections, game clock) would improve it.
- Game-day injuries: `supabase/functions/alerts/espn.ts` reads ESPN's public injury feed (checked live: 32 teams, statuses Out, Doubtful, Questionable, Injured Reserve, Active, Suspension). It is OFF by default because the feed is undocumented and not licensed for this (see `LIVE-DATA-RESEARCH.md`). Turn on with `insert into alerts.config (key, value) values ('espn_injuries', 'on');` and off by deleting the row. It polls at most every 5 minutes, only while an NFL game is live, matches on team plus name, only adds problems (never clears one), and holds until Sleeper's own table is refreshed. With it off, injuries are still daily from Sleeper.
- Tests: `node --test tests/alerts.test.ts` (34). Not pinned by a test: the 15 minute odds wait.

## Alerts, batch 4 (December 17, 2026; LIVE, commit e22ad31, function version 4)
- League news level: devices choose "Only the big stuff" or "Everything" for other teams' news. Events marked `minor` (waiver claims, recap ready, close games) skip devices on "big" unless the event is about their own team. Trades, finals, playoff spots, records, champion and big plays are always sent. New sign-ups start on "big"; devices that signed up before keep "all" (column default).
- Quiet-hour summary: with `digest` on, news that is still news in the morning (events with no `ttl` or `ttl` of 6 hours or more: trades, finals, records, playoffs, injuries, recaps) is stored in `alerts.pending` instead of dropped, then sent as one "While you were away" push at the first check after quiet hours end (3 lines and a count, max 20 waiting, rows older than 24 hours dropped). Points, big plays, lead changes and other short-lived alerts are still skipped.
- Mute: `mute` action (hours 24 or 0) sets `muted_until`; nothing is sent or queued to that device until then. Needs the device's own auth secret.
- Status line: the every-minute check saves `alerts.state` key `health`; the public `status` action returns only the time of the last check, and `/alerts` says "running" or, after 5 minutes, "may be late". If the function is an older version the line is simply hidden.
- Season rollover: `node scripts/new-season.mjs <new league id> [--write] [--through 2026:14]`. Checks the new league on Sleeper (NFL, newer season), counts the all-time records from `data/snapshot.json` (it reproduces the seeded 2026 week 14 numbers), and with `--write` swaps `LEAGUE_ID` in the function and `CURRENT_LEAGUE_ID` in `scripts/fetch-sleeper.mjs` and writes `supabase/rollover.sql`. It never runs SQL or deploys. The `--write` path against a real new league has not been run (no 2027 league exists yet).
- Shipped December 17, 2026 (owner approved all): migrations `watch_list` and `delivery` applied, function `alerts` version 4 deployed with JWT verification off, site pushed (Vercel build succeeded). Checked live afterward: ticks return 200 with `digests`, `health` is saved, the `status`, `save`, `get`, `mute`, `remove` actions work with a throwaway device (since removed). Not yet seen live: a push reaching a real phone, a digest or watch-list alert firing, the pending queue with a real quiet-hour event. Order that was used (and must be used again for any schema change): apply `20261218000000_watch_list.sql`, then `20261219000000_delivery.sql`, deploy function `alerts` (JWT verification off), then push the site. Deploying the function before both migrations breaks saves and every tick.
- Checked: 38 tests; the edge function and tests type-check against stubs for `web-push`, `postgres` and `Deno` (not against the real libraries). Not run anywhere: the database paths for pending, mute and status, because there is no Postgres or Deno here. Check them on the first live ticks.

## Big play replays, Replay vault and clips (December 18, 2026; pushed and deployed)
- `/big-plays`: dots-on-a-field replays of long passes and runs. Data: `scripts/fetch-bigplays.mjs` boils nflverse play-by-play (2022 to 2026, 40+ yards or 25+ yard touchdowns) into `data/bigplays.json`; `--seasons 2026 --fresh` refreshes one season and keeps the rest (the refresh workflow does this for 2026). The animation (`lib/replay.ts`) is a schematic: spot, gain, air yards and side are real, other positions are a guess (no public tracking data).
- `/replay-vault`: every play checked against the final score of the league matchup it fell in (`lib/consequence.ts`). "Won it": the starter's team won by no more than the play was worth. "Left on the bench": the player sat and the team lost by less than the play was worth (an upper bound). Points use the league's scoring settings, approximately. Regular season only; playoff weeks are not matched.
- Alert links: big play, opponent and watch-list alerts open `/big-plays?player=<Sleeper id>&season=&week=` (`replayUrlFor` in `supabase/functions/alerts/logic.ts`). It shows that player's plays from that week, or a "not posted yet" note, since nflverse posts play-by-play some time after a game (timing not confirmed). **The alert change needs the edge function deployed (the owner's yes) to take effect.**
- Clips: the NFL's footage is not copied or hosted. `data/clips.json` holds 39 official video pages on nfl.com (found by searching nfl.com and matching player, quarterback, yardage and game from the title or description; a few match on player, quarterback and yardage only, so spot-check if one looks wrong). Plays without one keep "Find the official highlight", a YouTube search. A YouTube link in `clips.json` is embedded and loads only after a click. Other hosts are ignored (`officialClipUrl`).
- Each replay now shows "Why it mattered in fantasy": the points line by line in league scoring (`pointsBreakdown`), who started the player, the final score, and what the play did to the result (`matchupStory`).
- Tests: `node --test tests/alerts.test.ts tests/replay.test.ts tests/consequence.test.ts`.

## Conventions to keep
- Every page has an "In plain English" blurb (`<Plain>`) and every stat is in the glossary. Keep copy plain, sentence case, no em dashes.
- Recaps and awards are template-written from real numbers. Do not invent numbers.
- Design: dark turf green, amber "scoreboard bulb" accent, jersey-style display font; one orchestrated animation on the home scoreboard.
- Do not deploy, publish, or send anything without the owner's explicit yes.

## Config
- `SITE_PASSWORD` env var turns on a password page (tested locally). Unset = open site. Site is marked `noindex`.
- `SITE_SESSION_EPOCH` (optional): set or change it and redeploy to log everyone out without changing the password. `GATE_EPOCH` in `lib/gate.ts` does the same from code.
- The Supabase publishable key in `lib/supabase-public.ts` is public by design; it can only call what the database grants to `anon`.

## Professional-grade pass (December 20, 2026, branch `pro-grade`)
- CI (`.github/workflows/ci.yml`): tests, typecheck, data check and a full build on every pull request and every code push to main (data-only commits skip it). Dependabot opens weekly grouped package updates and monthly action updates.
- Security headers on every response (`next.config.ts`): a CSP locked to the hosts the site uses (Sleeper, the Supabase project, YouTube no-cookie), nosniff, SAMEORIGIN framing, a strict referrer policy and a permissions policy. Pages are prerendered, so the CSP allows inline scripts (nonces would force every page to render per request). `robots.txt` disallows everything and is public.
- Password page: a shared attempt counter in Supabase (`public.gate_attempt`, migration `20261220000000_gate_and_errors.sql`) on top of the per-instance one: 10 tries per visitor per 10 minutes, keyed on an HMAC of the address keyed with the site password (so no one can forge a member's key). There is no site-wide block, because anyone with the public key could trigger it and lock everyone out. If Supabase is unreachable or the table is flooded full, it falls back to the per-instance limit. Wrong guesses also wait 400 ms. A stronger limit would need a server-only key (an env var) or a Vercel firewall rate-limit rule on `/api/unlock`. Known limit: anyone can fill the crash log's 200-per-hour quota with junk.
- Monitoring: Vercel Web Analytics and Speed Insights (turn both on in the Vercel dashboard, or their scripts 404), and browser crashes go to `monitor.client_errors` in Supabase (max 200 an hour, kept 30 days). Server errors stay in Vercel's runtime logs.
- Accessibility: every chart now has a "Show data" table (or, for the small rank sparklines, the ranks in its label). Team dropdowns no longer widen the page on phones.
- `refresh.yml` opens a `token-expiring` issue 30 days before the refresh token's 2027-12-21 expiry.

## Verification status
Last build: 1,650 static pages, no errors (December 20, 2026). 85 tests pass. Checked in a browser on the production build: no CSP violations on charts, replay vault, live scores, alerts, roster stock, teams; no horizontal overflow at 375 px on 30 pages including every tool. Untested: tools on a physical phone, the shared counter against the real database before the migration is applied.

## Known gaps and ideas
- Largest pages (redraft, charts, best ever, replay vault) are 370 to 460 KB raw but under 50 KB compressed, which is fine. Transaction pages are already split by week.
- ADP misses are mostly late picks beyond FFC's list (not bugs).
- Not built (need a database or paid keys): polls, pick'em, comments, logins, per-manager themes, notifications, email/text digest, AI recaps and "Ask the league", FantasyPros consensus rankings (needs API key; free-tier limits unverified), betting lines. Also not built: NFL strength of schedule, bye weeks, age curves, sound effects.

## Next steps
1. More polish (desktop and mobile review of main pages, copy and number spot checks).
2. Deploy to Vercel: put the project in git, create the project, set `SITE_PASSWORD`, deploy, verify, then optionally add a custom domain. Ask the owner before anything goes live.
3. Decide on a database/auth provider if community features are wanted.

## Hubs (added on the polish-and-consolidate branch)
Related analysis pages are tabs inside eight hubs: `/luck-and-skill`, `/title-odds`, `/drafts`, `/trade-center`, `/lineup-center`, `/waiver-center`, `/league-history`, `/rivalry-center`. The page bodies live in `app/_views/<tab>.tsx` (the underscore keeps them out of routing). `app/_hub/hubs.ts` lists each hub's tabs; to add a tab, drop a view in `_views` and add one `plain(...)` or `yearly(...)` line there. Season tabs live at `/<hub>/<tab>/<year>`. Every old address redirects (list in `next.config.ts`). Detail pages like `/rivalries/[a]/[b]` and `/teams/[id]` did not move.
Login: the `pf_access` cookie is signed, expires after 30 days, and six wrong passwords in ten minutes lock that visitor out (counts are per server instance, so it slows guessing but is not a hard wall).
Checks: `npm test` and `npm run typecheck`.

## Readability and accuracy pass (December 18, 2026, branch `readability-accuracy`)
- Final games only: `model.games` holds weeks Sleeper has scored (`last_scored_leg`); a week in progress lives in `model.liveGames` (home scoreboard and tab title only). Raw weekly readers use `isFinalWeek()`. Season PF/PA are summed from weekly scores. Best/worst records rank by win rate (`seasonPct`), since 2023+ seasons have 28 games. `tests/accuracy.test.ts` pins all of this; `npm test` now resolves extensionless lib imports via `tests/support/`.
- Full PPR only: Muffed notes that cite half-PPR fantasy points are hidden (`lib/muffed.ts`).
- Navigation: five sections (This week, History, Analytics, Tools, Just for fun) in `lib/sitemap.ts`; top nav Standings, Teams, Rosters, History, Analytics, Tools, Live; `/history` landing; "All pages" menu; `components/SectionIndex.tsx`.
- `Plain` now folds into a "How this works" toggle. `Takeaway` ("What this means") ends analytics pages with 2 to 4 computed sentences. Done on every analysis page except the list and story pages: all luck-and-skill, title odds, draft (lab, DNA, redraft, round value, title formula), trade (ledger, psychology, market, deadline), lineup and waiver pages, churn, matchup DNA, roster stock, comps, WAR, WPA, report card, inflation, GOAT, droughts, rivalry heat. Left without a box (lists, tools and story pages that just show records): hall of fame and shame, eras, arcs, best ever, timeline, milestones, achievements, rivalries, draft receipts, keepers, draft day, charts.
- Roster timelines: `/rosters/history` and `/rosters/history/[id]/[year]` (`lib/roster-history.ts`, `components/RosterTimeline.tsx`, `tests/roster-history.test.ts`).
- Last build: 1,649 static pages, 0 broken internal links (`/big-plays` is request-time, a link-check false positive).

## Refresh and alerts reliability (December 20, 2026; LIVE, merge 4ce42b5, function version 6)
- Found: GitHub ran 7 of about 50 scheduled refreshes between December 17 and 20, each 30 minutes to 5 hours late (every run that did start succeeded; Vercel deployed each in about 90 seconds). `fetch-sleeper.mjs` took 142 of each run's 156 seconds, re-downloading all five seasons. Every run committed and deployed even with no new data, because all three data files stamp `generatedAt` with the current time. Alerts were healthy: 1,432 ticks in 24 hours, all 200, median 1.4 s, slowest 6.8 s.
- Site refresh: finished seasons are copied from the saved snapshot (`--all` downloads them again); requests are 250 ms apart (Sleeper asks for under 1000 a minute) and retry network and 5xx errors. Fetch is about 12 s now. `scripts/data-file.mjs` writes a data file only when its contents change; the snapshot's timestamp alone is renewed after 60 minutes in a game window (20 hours otherwise) so the "League data updated" badge (amber after 90 minutes / 30 hours) stays green. `isGameWindow` moved to `lib/game-window.ts` (no imports) so the scripts can use it. Workflow: 10 minute job timeout, push retries.
- New trigger: `supabase/refresh-dispatch.sql` has pg_cron start the workflow through `workflow_dispatch` every 20 minutes. Needs a fine-grained token (this repo only, Actions read and write) stored in Vault as `github_refresh_token` by the owner; until then the job does nothing. The GitHub schedule stays as a backup.
- Alerts function (needs a deploy to take effect, no schema change): a failed push is tried once more at once on no answer, 429 or 5xx (`pushRetryable`, `pushRetryDelayMs` in `logic.ts`); Sleeper calls retry once; a failed league or player-table download keeps the saved copy instead of stopping every alert; a failed schedule download uses the saved schedule (state key `schedule`) instead of an empty one, which made every game look finished and could send a false "clear favorite" alert. Past 30 s into a tick (`TICK_BUDGET_MS`) push retries and the player-table refresh are skipped, so a partial outage cannot stretch a tick past pg_net's 55 s and overlap the next. A same-tag repeat push replaces the earlier notification silently (`sw.js` sets no `renotify`).
- Checked: `npm test` (76), `npm run typecheck`, `next build --webpack`, the edge function type-checks against stubs, live runs of all three fetch scripts (second run "unchanged"). Not run: the edge function under Deno, the pg_cron dispatch, the workflow on GitHub.
- Shipped December 20, 2026 (owner approved): site pushed (Vercel deployed 15:53 UTC); function `alerts` version 6 deployed through the Supabase connector with JWT verification off. Checked live: version 6 ticks return 200 in about 1 s and saved the `schedule` state (272 games). Still waiting on the owner: the GitHub token in Vault and the `site-refresh` cron job. Not yet seen live: a refresh run with the new scripts on GitHub, a push retry.

## Live scores and alert speed (December 20, 2026; LIVE, merge 42cc313, function version 7, alerts job every 30 s)
- Found: Sleeper's CDN answers with `s-maxage=60, stale-while-revalidate` (a plain request came back 94 s old, "UPDATING"; a request with a new query string came back fresh, "MISS"). The home page polled once a minute through that cache, so scores could be about 2 minutes behind; alerts read the same cache. Separately, `useLive("")` from the tab title (no team picked) overwrote the shared league id, and the next poll returned early without rescheduling, so the home scores could stop refreshing until the tab was hidden and shown again.
- Home page (`lib/live-client.ts`): URLs get `t=<10-second bucket>` (`freshUrl`); pace from Sleeper's NFL schedule (`paceMs`): 30 s while any game of the week is under way (any status other than `pre_game`/`complete`), 60 s on a day with games still to come (covers holiday games outside `isGameWindow`), 5 min otherwise; week and schedule re-read every 5 min; an empty league id no longer subscribes or overwrites. Checked in a browser with no team picked: polls at 1 s and 62 s with fresh URLs.
- Alerts: Sleeper calls use a unique query string (`fresh`), except the player table. pg_cron job 1 runs every 30 seconds (`cron.alter_job`); a lease (`alerts.state` key `lease`, 55 s) makes an overlapping check skip; `TICK_BUDGET_MS` 20 s.
- Monitoring: job `alerts-health` in `refresh.yml` runs `scripts/check-alerts.mjs` with every refresh and opens an issue labelled `alerts-stalled` (GitHub emails the owner) when the last check is over 10 minutes old or the function cannot be reached (e.g. Supabase pausing the free project, which its docs say happens after a week of too little database activity); it closes the issue when alerts run again.

## Feel and cleanup pass (December 26, 2026, branch `feel-and-cleanup`; LIVE, merge bab8ec8)
- Full list in `POLISH-REPORT.md`. Shared pieces: `lib/feel.ts` (movement, toasts, address state), `components/Feel.tsx` (toasts, tooltips, rubber band), `Glide.tsx` (sliding highlight, `Pills`, `GlideNav`), `HoldButton`, `Roll`, `SwipeRow`, `Seats`, `Reel`, `ShowMore`, `Stats`, `CopyLink`, `useQueryState`.
- Orange is for the main action, links and the current place. Chosen filters are white (`.pick`). Buttons are `.btn`, plus `.btn-main` for the one main action in a view.
- Tooltips: `data-tip`, plus `data-tap` when a phone tap should show it. Do not use `title`.
- A grid that holds a table needs a base `grid-cols-1`, or it pushes the page wide on phones.
