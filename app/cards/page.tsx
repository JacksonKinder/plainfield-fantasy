import Link from "next/link";
import { cardOf, identityIds } from "@/lib/identity";
import { CardFront } from "@/components/IdentityCard";
import { Reel } from "@/components/Reel";
import { Plain, PageTitle, Section } from "@/components/ui";

export const metadata = { title: "Manager cards" };

export default function Cards() {
  const cards = identityIds().map(cardOf);
  return (
    <>
      <PageTitle title="Manager cards" sub="One collectible card per manager." />
      <Plain>
        <p>
          Rarity comes from the all time GOAT ranking: legendary is rank 1, epic is ranks 2 and 3, rare is ranks 4 to 7, and everyone else is common.
          Open a card to flip it and see the numbers on the back.
        </p>
      </Plain>
      <Section title="The set">
        <Reel total={cards.length} className="sm:grid sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {cards.map((c) => (
            <li key={c.id} className="flex justify-center">
              <Link href={`/cards/${encodeURIComponent(c.id)}`} className="block aspect-[5/7] w-full max-w-xs transition hover:-translate-y-1">
                <CardFront c={c} />
              </Link>
            </li>
          ))}
        </Reel>
      </Section>
    </>
  );
}
