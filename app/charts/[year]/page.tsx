import { getModel, manager, season } from "@/lib/league";
import { eloHistory, weeklyScores } from "@/lib/series";
import { LineChart, Scatter } from "@/components/charts";
import { PointsRace } from "@/components/PointsRace";
import { Plain, PageTitle, Section, YearTabs } from "@/components/ui";

export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.map((s) => ({ year: String(s.year) }));
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  return { title: `${year} charts` };
}

export default async function Charts({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  const m = getModel();
  const s = season(year);
  const ws = weeklyScores(year);
  const lineSeries = ws.series.map((x) => ({ id: x.ownerId, label: manager(x.ownerId).name, color: manager(x.ownerId).color, values: x.values }));
  const race = ws.series.map((x) => {
    let total = 0;
    return { ownerId: x.ownerId, label: manager(x.ownerId).name, color: manager(x.ownerId).color, cum: x.values.map((v) => (total += v ?? 0)) };
  });
  const elo = eloHistory();
  const maxX = Math.max(...Object.values(elo.series).flatMap((a) => a.map((p) => p.x)));
  const eloSeries = Object.entries(elo.series)
    .filter(([id]) => manager(id).active)
    .map(([id, pts]) => ({
      id,
      label: manager(id).name,
      color: manager(id).color,
      values: Array.from({ length: maxX }, (_, i) => pts.find((p) => p.x === i + 1)?.rating ?? null),
    }));
  const eloLabels = Array.from({ length: maxX }, (_, i) => {
    const st = elo.seasonStarts.find((q) => q.x === i + 1);
    return st ? String(st.year) : "";
  });
  return (
    <>
      <PageTitle title={`${year} charts`} sub="The season as pictures." />
      <YearTabs base="/charts" years={m.seasons.map((x) => x.year)} active={year} />
      <Plain>
        <p>
          Charts make streaks and swings easy to see. Hover over a line to highlight one team. Everything here is regular season only, and it comes
          straight from the weekly scores.
        </p>
      </Plain>

      <Section title="Weekly scores">
        <LineChart series={lineSeries} labels={ws.weeks.map((w) => `Wk ${w}`)} ariaLabel={`Weekly scores for each team in ${year}`} step={20} />
        <Plain>
          <p>Each line is one manager. Higher means a bigger score that week. A steady flat line is a consistent team. A jagged line is boom or bust.</p>
        </Plain>
      </Section>

      <Section title="The points race">
        <PointsRace weeks={ws.weeks} series={race} />
        <Plain>
          <p>Press play to watch total points pile up week by week. Teams swap places as they pass each other.</p>
        </Plain>
      </Section>

      <Section title="Luck map: points scored vs. points against">
        <Scatter
          ariaLabel="Points for versus points against for every team"
          xLabel="Points scored (more is better)"
          yLabel="Points scored against you (less is better)"
          points={s.teams.map((t) => ({ id: t.ownerId, label: manager(t.ownerId).name, color: manager(t.ownerId).color, x: t.pf, y: t.pa }))}
        />
        <Plain>
          <p>
            Bottom right is the dream: you scored a lot and opponents scored little against you. Top left is the nightmare. A team far from the
            diagonal had an unusually easy or hard schedule.
          </p>
        </Plain>
      </Section>

      <Section title="Elo ratings over time (all seasons)">
        <LineChart series={eloSeries} labels={eloLabels} ariaLabel="Elo rating of every current manager over time" step={25} height={360} />
        <Plain>
          <p>
            Elo is a rating that goes up when you win and down when you lose, more so against strong opponents. This line chart follows every
            current manager since 2022. The labels mark the start of each season.
          </p>
        </Plain>
      </Section>
    </>
  );
}
