import { achievements } from "@/lib/stories";
import { Chip, Plain, PageTitle } from "@/components/ui";

export const metadata = { title: "Achievements" };

export default function Achievements() {
  const badges = achievements();
  return (
    <>
      <PageTitle title="Achievements" sub="Badges earned from real league history." />
      <Plain>
        <p>
          Badges are handed out automatically from the data. Some are for glory (Champion, Elo king), some are for pain (Basement dweller, Hard
          luck). A badge can have one holder or several. Each card says what it takes to earn it and who holds it right now. Your own badges also
          show on your manager page.
        </p>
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
    </>
  );
}
