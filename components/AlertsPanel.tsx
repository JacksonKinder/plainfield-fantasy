"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ALERTS_API, ALERT_CATEGORIES, MAX_WATCH } from "@/lib/alerts-client";
import { notice } from "@/lib/feel";
import { HoldButton } from "./HoldButton";
import { SwipeRow } from "./SwipeRow";
import { useMyTeam } from "./useMyTeam";

type Support = "checking" | "unsupported" | "ios-browser" | "ready";
type Prefs = { categories: string[]; mineOnly: boolean; quietStart: number | null; quietEnd: number | null; watch: string[]; leagueLevel: "big" | "all"; digest: boolean };
type WatchPlayer = { id: string; name: string; pos: string; team: string };
const DEFAULTS: Prefs = { categories: ALERT_CATEGORIES.map((c) => c.id), mineOnly: false, quietStart: 23, quietEnd: 8, watch: [], leagueLevel: "big", digest: true };

async function call(action: string, data: Record<string, unknown> = {}) {
  const r = await fetch(ALERTS_API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, ...data }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(typeof j.error === "string" ? j.error : `Request failed (${r.status})`);
  return j;
}

function keyBytes(b64: string) {
  const s = atob((b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

const hourLabel = (h: number) => `${h % 12 || 12} ${h < 12 ? "am" : "pm"}`;

export function AlertsPanel({ teams, players }: { teams: { id: string; name: string }[]; players: WatchPlayer[] }) {
  const raw = useMyTeam();
  const team = teams.find((t) => t.id === raw) ?? null;
  const [support, setSupport] = useState<Support>("checking");
  const [sub, setSub] = useState<PushSubscription | null>(null);
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [saved, setSaved] = useState(DEFAULTS);
  const [mutedUntil, setMutedUntil] = useState<string | null>(null);
  const [lastTick, setLastTick] = useState<string | null | undefined>(undefined); // undefined: not known yet

  useEffect(() => {
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
    const pushOk = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    let alive = true;
    (async () => {
      if (!pushOk) return setSupport(ios && !standalone ? "ios-browser" : "unsupported");
      setSupport("ready");
      if (!ALERTS_API) return;
      const reg = await navigator.serviceWorker.getRegistration("/");
      const existing = await reg?.pushManager.getSubscription();
      if (!existing || !alive) return;
      setSub(existing);
      try {
        const j = await call("get", { endpoint: existing.endpoint, auth: existing.toJSON().keys?.auth });
        if (alive && j.saved) {
          const p: Prefs = {
            categories: j.prefs.categories, mineOnly: j.prefs.mine_only, quietStart: j.prefs.quiet_start, quietEnd: j.prefs.quiet_end, watch: j.prefs.watch ?? [],
            leagueLevel: j.prefs.league_level ?? "all", digest: !!j.prefs.digest,
          };
          setPrefs(p);
          setSaved(p);
          setMutedUntil(j.prefs.muted_until ?? null);
        }
      } catch {
        // Keep the defaults on screen; saving again repairs it.
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // When the every-minute check last ran, so a stalled sender shows up on the page.
  useEffect(() => {
    if (!ALERTS_API) return;
    let alive = true;
    call("status").then((j) => alive && setLastTick(typeof j.lastTick === "string" ? j.lastTick : null)).catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  async function save(s: PushSubscription, p: Prefs) {
    await call("save", {
      subscription: s.toJSON(),
      ownerId: team?.id ?? null,
      categories: team ? p.categories : p.categories.filter((c) => !ALERT_CATEGORIES.find((a) => a.id === c)?.needsTeam),
      mineOnly: team ? p.mineOnly : false,
      quietStart: p.quietStart,
      quietEnd: p.quietEnd,
      watch: p.watch,
      leagueLevel: p.leagueLevel,
      digest: p.digest,
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "America/New_York",
    });
    setSaved(p);
  }

  async function turnOn() {
    setBusy(true);
    setProblem(null);
    try {
      // Ask first, straight from the tap: iPhones only allow the request in direct response to one.
      const perm = await Notification.requestPermission();
      if (perm !== "granted") throw new Error("Notifications are blocked for this site. Allow them in your browser or phone settings, then try again.");
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const { publicKey } = await call("config");
      const s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
      await save(s, prefs);
      setSub(s);
      notice("Alerts are on.", { label: "Send a test", run: () => sendTest(s) });
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function sendTest(s: PushSubscription) {
    await call("test", { endpoint: s.endpoint, auth: s.toJSON().keys?.auth }).then(
      () => notice("Test sent. It should arrive within a few seconds."),
      (e) => setProblem(e instanceof Error ? e.message : "The test could not be sent."),
    );
  }

  // Shows the change at once and puts it back if the server says no.
  async function mute(on: boolean) {
    if (!sub || busy) return;
    const before = mutedUntil;
    setBusy(true);
    setProblem(null);
    setMutedUntil(on ? new Date(Date.now() + 24 * 3600e3).toISOString() : null);
    try {
      const j = await call("mute", { endpoint: sub.endpoint, auth: sub.toJSON().keys?.auth, hours: on ? 24 : 0 });
      setMutedUntil(typeof j.mutedUntil === "string" ? j.mutedUntil : null);
    } catch (e) {
      setMutedUntil(before);
      notice(`${on ? "Not muted" : "Still muted"}. ${e instanceof Error ? e.message : "Something went wrong."}`, { ok: false });
    } finally {
      setBusy(false);
    }
  }

  async function act(kind: "save" | "test" | "off") {
    if (!sub) return;
    setBusy(true);
    setProblem(null);
    try {
      const auth = sub.toJSON().keys?.auth;
      if (kind === "save") {
        await save(sub, prefs);
        notice("Settings saved.");
      } else if (kind === "test") {
        await sendTest(sub);
      } else {
        await call("remove", { endpoint: sub.endpoint, auth });
        await sub.unsubscribe();
        setSub(null);
        notice("Alerts are off on this device.");
      }
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  const toggle = (id: string) =>
    setPrefs((p) => ({ ...p, categories: p.categories.includes(id) ? p.categories.filter((c) => c !== id) : [...p.categories, id] }));

  const dirty = JSON.stringify(prefs) !== JSON.stringify(saved);
  const muted = !!mutedUntil && new Date(mutedUntil).getTime() > Date.now();

  if (!ALERTS_API) return <p className="mt-6 rounded-md border border-chalk/10 bg-pitch p-4">Alerts are built but not switched on yet. Check back soon.</p>;
  if (support === "checking") return <p className="mt-6 text-fog">Checking this device...</p>;
  if (support === "ios-browser")
    return (
      <div className="mt-6 rounded-md border border-bulb/50 bg-pitch p-4">
        <p className="font-semibold">On iPhone and iPad, add the site to your Home Screen first.</p>
        <p className="mt-1">Apple only allows alerts from sites opened from the Home Screen (iOS 16.4 or newer). <Link href="/install" className="text-bulb underline">Here is how</Link>, then open the app and come back to this page.</p>
      </div>
    );
  if (support === "unsupported") return <p className="mt-6 rounded-md border border-chalk/10 bg-pitch p-4">This browser cannot receive alerts. Try Chrome, Edge, Firefox or Safari, or the app on your phone.</p>;

  return (
    <div className="mt-6">
      <Group title="What to send">
        <ul className="grid gap-x-8 gap-y-3 md:grid-cols-2">
          {ALERT_CATEGORIES.map((c) => {
            const off = c.needsTeam && !team;
            return (
              <li key={c.id}>
                <label className={`flex gap-3 ${off ? "opacity-50" : ""}`}>
                  <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-[#ff8433]" checked={!off && prefs.categories.includes(c.id)} disabled={off} onChange={() => toggle(c.id)} />
                  <span>
                    <span className="font-semibold">{c.label}</span>
                    <span className="block text-sm text-fog">{c.note}{off ? " Pick your team first." : ""}</span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </Group>

      <WatchList players={players} watch={prefs.watch} enabled={prefs.categories.includes("watch")} onChange={(change) => setPrefs((p) => ({ ...p, watch: change(p.watch) }))} />

      <Group title="News about other teams">
        {([
          ["big", "Only the big stuff", "Trades, matchup finals, playoff spots, records, big plays and the champion. Waiver claims, close games and recaps are skipped, unless they involve your team."],
          ["all", "Everything", "Also every waiver claim, close games late in the week and recap notices."],
        ] as const).map(([id, label, note]) => (
          <label key={id} className="mt-2 flex gap-3 first:mt-0">
            <input type="radio" name="league-level" className="mt-1 h-4 w-4 shrink-0 accent-[#ff8433]" checked={prefs.leagueLevel === id} onChange={() => setPrefs((p) => ({ ...p, leagueLevel: id }))} />
            <span>{label}<span className="block text-sm text-fog">{note}</span></span>
          </label>
        ))}
      </Group>

      <Group title="Whose news">
        {team ? (
          <label className="flex gap-3">
            <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-[#ff8433]" checked={prefs.mineOnly} onChange={(e) => setPrefs((p) => ({ ...p, mineOnly: e.target.checked }))} />
            <span>Only alerts about {team.name}<span className="block text-sm text-fog">Leave this off to hear about the whole league.</span></span>
          </label>
        ) : (
          <p>You get the whole league. <Link href="/me" className="text-bulb underline">Pick your team</Link> to get your own results and lineup reminders, or to limit alerts to your team.</p>
        )}
      </Group>

      <Group title="Quiet hours">
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2">
            From
            <select className="rounded border border-chalk/20 bg-turf px-2 py-1" value={prefs.quietStart ?? "off"}
              onChange={(e) => setPrefs((p) => (e.target.value === "off" ? { ...p, quietStart: null, quietEnd: null } : { ...p, quietStart: Number(e.target.value), quietEnd: p.quietEnd ?? 8 }))}>
              <option value="off">No quiet hours</option>
              {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{hourLabel(h)}</option>)}
            </select>
          </label>
          {prefs.quietStart !== null && (
            <label className="flex items-center gap-2">
              to
              <select className="rounded border border-chalk/20 bg-turf px-2 py-1" value={prefs.quietEnd ?? 8} onChange={(e) => setPrefs((p) => ({ ...p, quietEnd: Number(e.target.value) }))}>
                {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{hourLabel(h)}</option>)}
              </select>
            </label>
          )}
        </div>
        {prefs.quietStart !== null && (
          <label className="mt-3 flex gap-3">
            <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-[#ff8433]" checked={prefs.digest} onChange={(e) => setPrefs((p) => ({ ...p, digest: e.target.checked }))} />
            <span>Send a summary when quiet hours end<span className="block text-sm text-fog">Trades, finals, records and injury news from the night come as one alert. Live alerts like points and big plays are skipped, because they are out of date by morning.</span></span>
          </label>
        )}
        <p className="mt-2 text-sm text-fog">In your own time zone.{prefs.quietStart !== null && !prefs.digest && " Alerts that land in quiet hours are skipped, not saved for later."}</p>
      </Group>

      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-chalk/10 pt-6">
        {sub ? (
          <>
            <button type="button" disabled={busy} onClick={() => act("save")} className="btn btn-main">Save settings</button>
            <button type="button" disabled={busy} onClick={() => act("test")} className="btn">Send a test</button>
            <button type="button" aria-pressed={muted} onClick={() => mute(!muted)} className="btn">{muted ? "Unmute" : "Mute for 24 hours"}</button>
            <HoldButton disabled={busy} onHold={() => act("off")}>Hold to turn off alerts</HoldButton>
            {dirty && <span role="status" className="text-sm text-fog">Changes not saved yet.</span>}
          </>
        ) : (
          <button type="button" disabled={busy} onClick={turnOn} className="btn btn-main">{busy ? "Turning on..." : "Turn on alerts"}</button>
        )}
      </div>
      {problem && <p role="alert" className="mt-4 text-loss">{problem}</p>}
      {muted && <p role="status" className="mt-4">Muted until {new Date(mutedUntil as string).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" })}. Nothing is sent to this device until then.</p>}
      <StatusLine lastTick={lastTick} />
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section role="group" aria-label={title} className="mt-6 border-t border-chalk/10 pt-5 first:mt-0 first:border-0 first:pt-0">
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function WatchList({ players, watch, enabled, onChange }: { players: WatchPlayer[]; watch: string[]; enabled: boolean; onChange: (change: (w: string[]) => string[]) => void }) {
  const [q, setQ] = useState("");
  const byId = new Map(players.map((p) => [p.id, p]));
  const term = q.trim().toLowerCase();
  const matches = term.length < 2 ? [] : players.filter((p) => !watch.includes(p.id) && `${p.name} ${p.team}`.toLowerCase().includes(term)).slice(0, 8);
  const full = watch.length >= MAX_WATCH;
  return (
    <Group title="Watch list">
      <p className="text-sm text-fog">
        Pick up to {MAX_WATCH} players, on any team in the league, to get their new points and injury news.
        {!enabled && " Switch on Watch list under What to send first."}
      </p>
      {watch.length > 0 && (
        <ul className="mt-3 max-w-xl">
          {watch.map((id) => {
            const p = byId.get(id);
            return (
              <SwipeRow
                key={id}
                action="Remove"
                label={`Remove ${p?.name ?? id} from the watch list`}
                onAction={() => {
                  onChange((w) => w.filter((x) => x !== id));
                  notice(`${p?.name ?? "Player"} removed.`, { label: "Undo", run: () => onChange((w) => (w.includes(id) ? w : [...w, id])) });
                }}
              >
                {p ? p.name : `Player ${id}`} {p && <span className="text-fog">{p.pos}, {p.team}</span>}
              </SwipeRow>
            );
          })}
        </ul>
      )}
      <label className="mt-3 block">
        <span className="mb-1 block text-sm text-fog">{full ? "Watch list is full. Remove a player to add another." : "Find a player by name"}</span>
        <input type="search" value={q} disabled={full} onChange={(e) => setQ(e.target.value)} placeholder="Start typing a name" className="w-full max-w-sm rounded-md border border-chalk/20 bg-turf px-3 py-2 disabled:opacity-50" />
      </label>
      {matches.length > 0 && (
        <ul className="mt-2 max-w-sm divide-y divide-chalk/10 rounded-md border border-chalk/10 bg-pitch/60">
          {matches.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => { onChange((w) => [...w, p.id]); setQ(""); }} className="w-full px-3 py-2 text-left hover:bg-chalk/10">
                {p.name} <span className="text-fog">({p.pos}, {p.team})</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {term.length >= 2 && !matches.length && <p className="mt-2 text-sm text-fog">No match. The list covers current NFL players who have been on a league roster.</p>}
      <p className="mt-3 text-sm text-fog">Points alerts need the player to be on someone&apos;s roster in the league, starter or bench. Injury news works for anyone on the list.</p>
    </Group>
  );
}

function StatusLine({ lastTick }: { lastTick: string | null | undefined }) {
  if (lastTick === undefined) return null;
  if (lastTick === null) return <p className="mt-4 text-sm text-fog">The alert sender has not checked in yet.</p>;
  const mins = Math.max(0, Math.round((Date.now() - new Date(lastTick).getTime()) / 60000));
  const ago = mins < 1 ? "less than a minute ago" : mins === 1 ? "1 minute ago" : mins < 120 ? `${mins} minutes ago` : `${Math.round(mins / 60)} hours ago`;
  return mins > 5 ? (
    <p role="status" className="mt-4 text-sm text-loss">The alert sender last checked {ago}, so alerts may be late. This page cannot fix that; tell the site owner.</p>
  ) : (
    <p className="mt-4 text-sm text-fog">Alerts are running. The sender last checked {ago}.</p>
  );
}
