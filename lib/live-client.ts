// One shared poll of Sleeper's live scores for the browser. Everything that shows live points (the home scoreboard, the tab title)
// reads from here, so a page with several of them still makes one request per round. How often it asks follows the NFL schedule:
// every 30 seconds while a game is being played, every minute on a day with games still to come (or, when the schedule cannot be
// read, in the usual game-day hours), and every 5 minutes otherwise. It stops while the tab is hidden and catches up as soon as the
// tab is shown again. After a failed try it retries sooner, then backs off.
import { useSyncExternalStore } from "react";
import { isGameWindow } from "./game-window";

const API = "https://api.sleeper.app";
export const LIVE_MS = 30_000;
export const GAME_DAY_MS = 60_000;
export const QUIET_MS = 300_000;
const CONTEXT_MS = 5 * 60_000; // the week and the schedule are read again this often

export type LiveSnap = { leagueId: string | null; week: number | null; points: Record<number, number>; at: number | null; failed: boolean };
const EMPTY: LiveSnap = { leagueId: null, week: null, points: {}, at: null, failed: false };
type Game = { week: number; date: string; status: string };

let snap: LiveSnap = EMPTY;
const subs = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;
let misses = 0;
let leagueId: string | null = null;
let loading = false;
let ctx: { week: number; games: Game[] | null; at: number } | null = null;

export { isGameWindow };

/** Sleeper's CDN may answer with scores more than a minute old (s-maxage=60 plus stale-while-revalidate). A query string that changes
 *  every 10 seconds gets a fresh answer, while league members who look at the same moment still share one. */
export const freshUrl = (url: string, now = Date.now()) => `${url}${url.includes("?") ? "&" : "?"}t=${Math.floor(now / 10_000)}`;

const etDate = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(d); // YYYY-MM-DD

/** How long to wait before the next look. Any status other than "pre_game" or "complete" counts as a game being played. */
export function paceMs(games: Game[] | null, week: number | null, now = new Date()): number {
  const wk = games && week ? games.filter((g) => g.week === week) : [];
  if (wk.length) {
    if (wk.some((g) => g.status !== "pre_game" && g.status !== "complete")) return LIVE_MS;
    const today = etDate(now);
    return wk.some((g) => g.date === today && g.status === "pre_game") ? GAME_DAY_MS : QUIET_MS;
  }
  return isGameWindow(now) ? GAME_DAY_MS : QUIET_MS;
}

async function getJson<T>(url: string, now: number): Promise<T> {
  const r = await fetch(freshUrl(url, now), { cache: "no-store" });
  if (!r.ok) throw new Error(`${r.status}`);
  return (await r.json()) as T;
}

async function context(now: number) {
  if (ctx && now - ctx.at < CONTEXT_MS) return ctx;
  const state = await getJson<{ week: number; season: string }>(`${API}/v1/state/nfl`, now);
  let games: Game[] | null = null;
  try {
    const raw = await getJson<Game[]>(`${API}/schedule/nfl/regular/${state.season}`, now);
    if (Array.isArray(raw)) games = raw.map((g) => ({ week: g.week, date: g.date, status: g.status }));
  } catch {
    // no schedule: pace by the usual game-day hours instead
  }
  ctx = { week: state.week, games, at: now };
  return ctx;
}

async function load() {
  const id = leagueId;
  if (!id || loading) return;
  loading = true;
  const now = Date.now();
  try {
    const { week } = await context(now);
    const rows: { roster_id: number; points: number }[] = await getJson(`${API}/v1/league/${id}/matchups/${week}`, now);
    if (!Array.isArray(rows)) throw new Error("bad response");
    snap = { leagueId: id, week, points: Object.fromEntries(rows.map((r) => [r.roster_id, r.points ?? 0])), at: Date.now(), failed: false };
    misses = 0;
  } catch {
    misses++;
    snap = { ...snap, failed: true };
  } finally {
    loading = false;
  }
  emit();
  schedule();
}

const emit = () => subs.forEach((f) => f());
const pace = () => paceMs(ctx?.games ?? null, ctx?.week ?? null);

function schedule() {
  clearTimeout(timer);
  if (!subs.size) return;
  const normal = pace();
  const wait = misses ? Math.min(normal, 10_000 * 2 ** (misses - 1)) : normal; // 10s, 20s, 40s, then the usual pace
  timer = setTimeout(() => {
    if (document.visibilityState === "visible") void load();
    else schedule();
  }, wait);
}

function onVisible() {
  if (document.visibilityState === "visible" && subs.size && (!snap.at || Date.now() - snap.at >= Math.min(pace(), 45_000))) void load();
}

function subscribe(cb: () => void) {
  subs.add(cb);
  if (subs.size === 1) {
    document.addEventListener("visibilitychange", onVisible);
    void load();
  }
  return () => {
    subs.delete(cb);
    if (!subs.size) {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    }
  };
}

const noSubscribe = () => () => {};
const current = () => snap;
const empty = () => EMPTY;

/** Live points by roster id for this league. Before the first answer (and on the server) it is empty, so pages show their saved numbers.
 *  An empty league id (the tab title when no team is picked) neither subscribes nor replaces the league the scoreboard asked for:
 *  it used to, which stopped the home scores from refreshing. */
export function useLive(league: string): LiveSnap {
  if (league) leagueId = league;
  return useSyncExternalStore(league ? subscribe : noSubscribe, league ? current : empty, empty);
}
