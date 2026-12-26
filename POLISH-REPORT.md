# Fantasy site: UI cleanup and 25 interactions

December 26, 2026. Branch `feel-and-cleanup`. **Live since December 26, 2026** (merge `bab8ec8`). Same rules as the C4TT dashboard pass: no features or data removed, no new packages, league numbers untouched.

## Biggest problems fixed

| Problem | What changed |
|---|---|
| Too many things moved or glowed at once | Stopped the logo shimmer, stripe shine, champion shimmer, pulsing live dots, card tilt, trophy spotlight and score-bar glow. The background (aurora, footballs, embers, snow) stays. |
| Orange meant everything | Orange now marks the main button, links and where you are. Chosen filters are white. |
| Boxes inside boxes | Headline numbers, section pages, keepers, title counts and recap awards are flat rows in one panel. |
| "How this works" boxes took over pages | Now a quiet line that opens when clicked. Every explanation is still there. |
| Very long pages | Recaps open the latest week and fold the rest. Records show five rows, then "Show all". Players show 25, then "Show more". |
| Crowded phone header | Three rows became two. |

Page height before and after (computer / phone):

| Page | Before | After |
|---|---|---|
| Recaps | 13,662 / 26,301 | 1,959 / about 2,800 |
| Players | 5,971 / 6,259 | 1,732 / about 2,000 |
| Records | 6,100 / 9,240 | about 4,400 / 7,400 |
| Team page | 4,123 / 5,288 | about 3,500 / 4,400 |

## Bugs found and fixed

- **Search showed wrong results.** Some pages were listed twice, and the copies stayed on screen for unrelated searches ("luck" showed "Live scores"). A test now covers this.
- **Playoff scenarios kept impossible champions.** Changing an earlier round could leave a knocked-out team as champion.
- **Three pages were too wide on phones:** draft lab, re-draft and TV mode.
- **Names ran into scores** in phone tables, and the points column was cut off on the home and players pages.
- **"Live" was cut off** in the menu in newspaper mode.
- **Failed live scores** had no way to retry. There is now a "Try again" button.

## Where the 25 interactions are

| # | Interaction | Where |
|---|---|---|
| 1 | Safe triangle | All pages menu: move diagonally without switching section |
| 2 | Hold to confirm | Turn off alerts; restart a mock draft in progress |
| 3 | Concentric corners | Filter groups, menu, search |
| 4 | Tabular numbers | All tables, stats and scores |
| 5 | Menu grows from its button | All pages |
| 6 | Pulse to confirm | Your team in the header, after you pick it |
| 7 | Card expands into page | Teams list to team page |
| 8 | Blurred icon swap | Copy link; newspaper button |
| 9 | Rubber band scroll | Search results; section tabs |
| 10 | Stage the focus | Page dims and blurs behind search |
| 11 | Theme wipe from the button | Newspaper mode |
| 12 | Rolling numbers | Live scores; trade analyzer |
| 13 | Text decode | Password page heading |
| 14 | Drag lift | Mock draft order, Real managers mode (arrow keys work too) |
| 15 | Avatar fan-out | Busiest managers on transactions |
| 16 | Toast stack | All messages, with Undo where something was cleared |
| 17 | Swipe actions | Alerts watch list on a phone |
| 18 | Checkmark draw | Success messages |
| 19 | Carousel depth | Manager cards on a phone |
| 20 | Delete collapse | Alerts watch list |
| 21 | Sliding tabs | Menu, years, section tabs, filters |
| 22 | Staggered entrance | First visit to each page only |
| 23 | Instant response | Mute alerts; goes back if the server refuses |
| 24 | Error shake | Wrong password |
| 25 | Instant tooltips | Badges, rivalry grid, scoring columns; first waits, next is instant |

Also new: filters, standings view, trades and playoff picks are kept in the address, so they survive a refresh. Trades and brackets have a "Copy link" button.

## Removed

- "Team names through the years" on team pages. The names are in the season table.
- The empty 2026 trophy card and the champion list in the trophy room banner, which repeated the cards below.
- Default-state badges such as "free agent", and repeated "refreshes every minute" notes.

## Checked

- 88 tests, type check, data check and full build of 1,659 pages pass.
- Every interaction except 3 and 4 (which are styling) ran as a script in Chrome with real mouse, keyboard or touch input.
- 169 internal links work. 28 main pages at 1440, 1280, 1024, 768 and 390 wide, and 99 pages at phone width, do not scroll sideways and show no page errors.
- Also checked: newspaper mode, printing records, no search results, failed live scores, page not found.

## Not checked

- A real iPhone or Android phone, Safari or Firefox. Phone checks used Chrome's phone mode.
- Dragging the draft order by touch (mouse and keyboard were checked).
- Real alerts. The alerts page was tested against a stand-in, so nothing was sent to the live service.
- A score changing during a live game. The rolling digits were checked in the trade analyzer.

## Your call

- Background footballs, embers and snow stay, because you asked for the motion back on C4TT.
- The snap wipe between pages stays too.

## Undo

Revert merge commit `bab8ec8` and push to restore the old look; no data or settings change.
