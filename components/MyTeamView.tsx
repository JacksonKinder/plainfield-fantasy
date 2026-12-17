"use client";

import Link from "next/link";
import type { TeamCard } from "@/lib/feed";
import { setMyTeam, useMyTeam } from "./useMyTeam";

function Avatar({ c, size = 40 }: { c: TeamCard; size?: number }) {
  return c.avatar ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`https://sleepercdn.com/avatars/thumbs/${c.avatar}`}
      alt=""
      width={size}
      height={size}
      className="rounded-full object-cover"
      style={{ width: size, height: size, boxShadow: `0 0 0 2px ${c.color}` }}
    />
  ) : (
    <span className="grid place-items-center rounded-full font-bold text-turf" style={{ width: size, height: size, background: c.color }}>
      {c.name.slice(0, 2).toUpperCase()}
    </span>
  );
}

export function MyTeamView({ cards }: { cards: TeamCard[] }) {
  const id = useMyTeam();
  const me = cards.find((c) => c.id === id);

  if (!me) {
    return (
      <section aria-labelledby="pick" className="mt-8">
        <h2 id="pick" className="display text-3xl">Pick your team</h2>
        <p className="mt-2 text-fog">Tap your name. No password.</p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => setMyTeam(c.id)}
                className="flex w-full items-center gap-3 rounded-md border border-chalk/10 bg-pitch p-3 text-left hover:border-bulb"
              >
                <Avatar c={c} />
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{c.name}</span>
                  <span className="block truncate text-sm text-fog">{c.teamName} · {c.record}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center gap-4">
        <Avatar c={me} size={56} />
        <div className="min-w-0 flex-1">
          <p className="display truncate text-4xl" style={{ color: me.color }}>{me.name}</p>
          <p className="truncate text-fog">{me.teamName}</p>
        </div>
        <button type="button" onClick={() => setMyTeam(null)} className="rounded-full border border-chalk/20 px-4 py-1.5 text-sm font-semibold text-fog hover:border-chalk/60 hover:text-chalk">
          Change team
        </button>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Record", me.record],
          ["Standing", `#${me.rank}`],
          ["Points for", me.pf],
          ["Status", me.status],
        ].map(([k, v]) => (
          <div key={k} className="rounded-md border border-chalk/10 bg-pitch p-3">
            <dt className="text-sm text-fog">{k}</dt>
            <dd className="display num mt-1 text-2xl">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <section className="rounded-md border border-chalk/10 bg-pitch p-4">
          <h2 className="display text-2xl">This week</h2>
          <p className="mt-2">{me.thisWeek ? `${me.thisWeek.label}: you play ${me.thisWeek.opponent}.` : "No game this week."}</p>
          {me.lastGame && (
            <p className={`mt-2 text-sm ${me.lastGame.win ? "text-win" : me.lastGame.win === false ? "text-loss" : "text-fog"}`}>
              Week {me.lastGame.week}: {me.lastGame.text}
            </p>
          )}
        </section>
        <section className="rounded-md border border-chalk/10 bg-pitch p-4">
          <h2 className="display text-2xl">Injury watch</h2>
          {me.injuries.length ? (
            <ul className="mt-2 space-y-1">{me.injuries.map((t) => <li key={t}>{t}</li>)}</ul>
          ) : (
            <p className="mt-2">No injury tags on your roster.</p>
          )}
        </section>
      </div>

      <section className="mt-4 rounded-md border border-chalk/10 bg-pitch p-4">
        <h2 className="display text-2xl">Your latest moves</h2>
        {me.moves.length ? (
          <ul className="mt-2 divide-y divide-chalk/10">
            {me.moves.map((mv, i) => (
              <li key={i} className="py-2"><span className="num text-fog">Week {mv.week}</span> · {mv.text}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-2">No moves yet this season.</p>
        )}
      </section>

      <p className="mt-6 flex flex-wrap gap-3">
        <Link href={`/teams/${encodeURIComponent(me.id)}`} className="rounded-full border border-bulb bg-bulb px-4 py-1.5 font-semibold text-turf">Full team page</Link>
        <Link href="/whats-new" className="rounded-full border border-bulb px-4 py-1.5 font-semibold text-bulb">What&apos;s new</Link>
        <Link href="/alerts" className="rounded-full border border-bulb px-4 py-1.5 font-semibold text-bulb">Alerts</Link>
      </p>
    </div>
  );
}
