# Live alerts: data and delivery research (December 17, 2026)

The research behind the alerts. Step 2 (league events on Sleeper, sent from Supabase) is built from it. Step 3 (live per-player and big-play alerts) still waits on the data feed decision in section 5.

## 1. Where live data can come from

| Source | Update speed | Cost | Licence and risk | Fits |
|---|---|---|---|---|
| Sleeper API (already used by the site) | League matchup points and per-player points change during games. The site's Live page already polls it every 60 seconds. Not benchmarked yet: no game was live when I checked (Thursday, December 17, 2026, 19:19 UTC, all games "Scheduled"). | Free | Free for **non-commercial** use. Stay under 1,000 calls a minute or risk an IP block. The player table (injury status) is about 5 MB and should be fetched at most once a day. No play-by-play. | Best fit for "a player on your team just scored points" and lineup reminders. Also league events: trades, waivers, matchup finals. |
| ESPN unofficial API (`site.api.espn.com`) | Scoreboard, box score, play-by-play and injuries respond. Not benchmarked live. | Free | Undocumented and unsupported. Public notes show it breaking without warning. I could not confirm ESPN's terms for this use, so treat it as unlicensed and fragile. | A backup for big plays only. Not something to build the alerts on. |
| nflverse (current data source) | Files update **after** games, nightly in season. | Free | Open data, attribution already in the footer. | Cannot do live. Fine for recaps and records. |
| MySportsFeeds | Live access is a higher tier than the "Non-Live" prices shown. Play-by-play is an add-on called DETAILS. | Personal use from $5 a month (CAD), commercial from $39 a month (CAD), both for core Non-Live feeds. Live tiers and add-ons are priced separately and I could not see them. | Personal-use pricing needs approval and is meant for individual use. A private league site might qualify, so ask them. | The cheapest real feed with play-by-play if Sleeper is not enough. |
| SportsDataIO | Live play-by-play endpoints exist. The live box score refreshes every 5 seconds or 1 to 15 minutes depending on the endpoint. | Self-serve fantasy data from $99 a month, **delayed a day** (reported by a comparison site, not by SportsDataIO). Live commercial use is quoted by sales. | Built for commercial products. | Too costly for a league site. |
| Sportradar | Play-by-play and box score cache for 3 seconds during live games. | 30-day trial. Production access goes through sales, no public price. | Enterprise licence. | Overkill. |
| SmartDraftBoard and Muffed (already connected) | Not live. Muffed says in-season play-level charting updates, but through nflverse and FTN, so after games. | Part of the connectors | Muffed requires its attribution line as returned. | Good for "why it matters" notes and projections. Not for alerts. |

### What this means
- **League events and "your player scored points" can run on Sleeper alone**, for free, by polling every few minutes while games are on. That covers: any points scored, matchup finals, close games, trades and waiver claims, lineup reminders and playoff changes.
- **Real play-by-play (long touchdowns, catches as they happen) needs a paid or unofficial feed.** The cheapest legitimate path is MySportsFeeds with the DETAILS add-on at live access. I could not confirm that price. Ask them for personal-use live pricing before committing.
- Sleeper's point changes arrive as a running total per player. An alert like "Name just scored 6.2 more points" is possible. Naming the exact play ("62-yard touchdown") is not, without play-by-play.

## 2. Phones and browsers

- **iPhone and iPad:** web push works only for a site added to the Home Screen, on iOS 16.4 or later (Apple's documentation). Alerts must be shown right away (Safari revokes permission for silent pushes) and the permission request has to come from a tap on a button. No Apple Developer account is needed.
- **EU iPhones:** Apple removed Home Screen web apps there in iOS 17.4, so push is broken for people in the EU. League members in the US are not affected.
- Newer iOS versions (18.4) add "Declarative Web Push", which shows a notification without running a service worker. Not required.
- Android and desktop Chrome, Edge and Firefox support web push with no install. Desktop Safari supports it on macOS 13 or later.
- Every alert needs a "VAPID" key pair, which is free and is generated once. Messages are encrypted and capped at 4 KB.

## 3. Who runs the checks

| Option | Reality |
|---|---|
| GitHub Actions on a schedule | Five minutes is the shortest interval, and GitHub documents delays and dropped runs under load. Community reports show 5-minute schedules starting hours late or not at all. Fine for the hourly data refresh. **Not dependable for game-day alerts.** |
| Vercel Cron | **Hobby plan: once a day only**, and the run can land anywhere in the hour. Pro plan (paid) allows once a minute. |
| Supabase scheduled function (pg_cron plus an Edge Function) | Can run every minute on the same service that stores the sign-ups. I have not checked the free tier limits. |
| A cron ping service calling a Vercel function | Works with the free Vercel plan, but adds one more outside account. |

My recommendation for step 2: use **Supabase** for the sign-up table and a per-minute scheduled check, sending web push straight from its function. That keeps it to one new service and avoids the Vercel Pro plan. It is a recommendation, not a decision. Creating the project and running the first migration both need your yes.

## 4. What I built now (step 1, no database)
- Pick your team (no password), saved in the browser. A header chip, an amber highlight on that manager's links everywhere, a `/me` page and a `/whats-new` feed.
- Alert categories, quiet hours and "my team only" need a place to store them per person, so they wait for step 2.

## 5. Decisions I need from you
1. Approve Supabase as the database and sender for step 2, or name another.
2. Decide whether step 3 stays on Sleeper only (no play-by-play, free) or adds a paid feed. If paid, who asks MySportsFeeds about personal-use live pricing.

## 6. Paid feed pricing check (December 17, 2026)

Goal: name the play ("62-yard touchdown") for a player on someone's roster, within a minute or so. Prices are from each vendor's public pages today.

| Feed | Public price | Live in-game data? | Verdict |
|---|---|---|---|
| MySportsFeeds | Personal use from $5 a month (CAD), commercial from $39 a month (CAD). Both are for core feeds at the **Non-Live** level. Play-by-play is the separate DETAILS add-on. | Yes, but at a higher access level whose price is **not published**. Its FAQ says live games change every few seconds, and a subscription can have a request-frequency limit (for example every 5 minutes). Data is entered by staff and subscribers, not a league feed. | The only plausible low-cost route. Needs a quote. |
| SportsDataIO Discovery Lab (hobby tier) | NFL Fantasy $599 a season, Fantasy + Odds $899 a season, access until 2/15/2027. | **No.** Player stats and scores arrive at 6 am ET the next day. 100 calls a day on the $599 plan, 1,000 on the $899 plan. "Live" is a separate upgrade with no public price. | Not live. Do not buy. |
| SportsDataIO commercial | Quote only. Licences are for commercial products. | Yes, live play-by-play. | Not for a private league site. |
| Sportradar | Quote only (30-day trial). | Yes, 3-second cache. | Enterprise. Skip. |
| Lineup Experts API | NFL $39 a month or $229 a season. Fantasy league add-on $19 a league. | **No.** Its docs list player stats within 15 minutes of game completion. | Not live. Skip. |
| Sleeper (already in use) | Free, non-commercial. | Running point totals per player, so "Name just scored 6.2 more points" works. No play names. | Baseline for step 3. |

### What this means
- No public price exists for live NFL play-by-play at hobby level. The two cheap listed options (Lineup Experts, Discovery Lab) are not live.
- A realistic ceiling for a hobby live feed is unknown until MySportsFeeds quotes it. SportsDataIO's self-serve tier shows $599 to $899 a season for data that is a day late.
- Step 3 without a paid feed: alert on points from Sleeper's player points ("Name scored 6.2 more points, 18.4 total") for players on a person's team, plus Sleeper's injury status changes. It cannot say what the play was, so it cannot flag a long touchdown by distance. A points jump of 10 or more in one update is a usable stand-in for "big play".

### Next move
Ask MySportsFeeds for a personal-use quote for NFL with DETAILS (play-by-play) at live or near-real-time access, for one private 12-team league site with no ads or subscriptions. A draft message is for the owner to send.
