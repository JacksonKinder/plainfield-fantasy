import { manager } from "@/lib/league";
import { previews } from "@/lib/series";
import { eloRatings } from "@/lib/analytics";
import { UsageTable } from "@/components/usage";
import { Chip, Plain, PageTitle } from "@/components/ui";
import { HearRecap } from "@/components/HearRecap";

export const metadata = { title: "Matchup previews" };

export default function Preview() {
  const p = previews();
  const elo = eloRatings();
  return (
    <>
      <PageTitle title={`Week ${p.week} previews`} sub="The tale of the tape for every game." />
      <p className="mt-4">
        <HearRecap
          label="Hear the previews"
          text={`Welcome to the Plainfield Fantasy Network. Here are the week ${p.week} previews. ${p.games
            .map((g) => `${manager(g.a).name} against ${manager(g.b).name}. ${g.label}. We give ${g.winA >= 0.5 ? manager(g.a).name : manager(g.b).name} a ${Math.round(Math.max(g.winA, 1 - g.winA) * 100)} percent chance.`)
            .join(" ")}`}
        />
      </p>
      <Plain>
        <p>
          Each card is a preview of an upcoming game. <strong>Typical score</strong> is what a team usually scores, from its season and its last six
          weeks. The bar shows our estimate of who wins, based on those scores and how much each team swings from week to week. It is a coin flip
          weighted by form, not a promise. <strong>Rating</strong> is the team&apos;s Elo. Key players are the three best performers on the roster over
          the last four weeks.
        </p>
      </Plain>
      <div className="mt-8 space-y-10">
        {p.games.map((g) => {
          const A = manager(g.a), B = manager(g.b);
          return (
            <article key={g.a + g.b} className="rounded-lg border border-bulb/30 bg-pitch p-6">
              <p className="text-center text-bulb">{g.label}</p>
              <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4">
                <div>
                  <p className="display break-words text-3xl sm:text-4xl" style={{ color: A.color }}>{g.aTeam}</p>
                  <p className="text-fog"><Chip id={g.a} /></p>
                  <p className="num mt-1 text-sm text-fog">Typical score {g.aMean} · Rating {Math.round(elo.get(g.a)?.rating ?? 1500)}</p>
                </div>
                <p className="display text-3xl text-fog">vs</p>
                <div className="text-right">
                  <p className="display break-words text-3xl sm:text-4xl" style={{ color: B.color }}>{g.bTeam}</p>
                  <p className="flex justify-end text-fog"><Chip id={g.b} /></p>
                  <p className="num mt-1 text-sm text-fog">Typical score {g.bMean} · Rating {Math.round(elo.get(g.b)?.rating ?? 1500)}</p>
                </div>
              </div>
              <div className="mt-5">
                <div className="flex h-4 overflow-hidden rounded bg-chalk/10" role="img" aria-label={`${A.name} ${(g.winA * 100).toFixed(0)} percent, ${B.name} ${((1 - g.winA) * 100).toFixed(0)} percent`}>
                  <div style={{ width: `${g.winA * 100}%`, background: A.color }} />
                  <div style={{ width: `${(1 - g.winA) * 100}%`, background: B.color }} />
                </div>
                <p className="num mt-1 flex justify-between text-sm font-semibold">
                  <span>{(g.winA * 100).toFixed(0)}%</span>
                  <span>{((1 - g.winA) * 100).toFixed(0)}%</span>
                </p>
              </div>
              <p className="mt-4 text-center text-fog">
                All-time series: {A.name} {g.history.aWins}, {B.name} {g.history.bWins}
                {g.history.ties ? `, ${g.history.ties} ties` : ""}
                {g.history.meetings[0] ? ` · last meeting ${g.history.meetings[0].season} week ${g.history.meetings[0].week}` : ""}
              </p>
              {(g.aKey.length > 0 || g.bKey.length > 0) && (
                <div className="mt-5 grid gap-4 lg:grid-cols-2">
                  <UsageTable rows={g.aKey} />
                  <UsageTable rows={g.bKey} />
                </div>
              )}
            </article>
          );
        })}
        {!p.games.length && <p className="text-fog">No upcoming games found.</p>}
      </div>
    </>
  );
}
