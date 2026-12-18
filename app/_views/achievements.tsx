import { achievements } from "@/lib/stories";
import { Chip, Plain, PageTitle, Takeaway } from "@/components/ui";
import { manager } from "@/lib/league";

export const metadata = { title: "Achievements" };

export default function Achievements() {
  const badges = achievements();
  return (
    <>
      <PageTitle title="Achievements" sub="Badges earned from real league history." />
      <Plain>
        <p>Badges are handed out automatically from the data: some for glory, some for pain. Each card says what it takes and who holds it now.</p>
      </Plain>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {badges.map((b) => (
          <li key={b.id} className="rounded-lg border border-chalk/10 bg-pitch p-5">
            <p className="display text-3xl text-bulb">{b.title}</p>
            <p className="mt-1 text-fog">{b.blurb}</p>
            <ul className="mt-3 space-y-1.5">
              {b.holders.map((h) => (
                <li key={h.ownerId} className="flex flex-wrap items-center justify-between gap-2 border-t border-chalk/10 pt-1.5">
                  <Chip id={h.ownerId} />
                  <span className="num text-sm text-fog">{h.detail}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      {(() => {
        const tally = new Map<string, number>();
        for (const b of badges) for (const h of b.holders) tally.set(h.ownerId, (tally.get(h.ownerId) ?? 0) + 1);
        const top = [...tally].sort((a, b) => b[1] - a[1])[0];
        const shared = badges.filter((b) => b.holders.length > 1).length;
        return (
          <Takeaway
            points={[
              top && `${manager(top[0]).name} holds the most badges (${top[1]} of ${badges.length}).`,
              `${badges.length - shared} of ${badges.length} badges have a single holder right now, and ${shared} are shared.`,
            ]}
          />
        );
      })()}
    </>
  );
}
