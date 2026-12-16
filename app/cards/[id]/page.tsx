import Link from "next/link";
import { cardOf, identityIds } from "@/lib/identity";
import { manager } from "@/lib/league";
import { CardBack, CardFront } from "@/components/IdentityCard";
import { IdentityFlip } from "@/components/IdentityFlip";
import { Plain, PageTitle } from "@/components/ui";

export const dynamicParams = false;
export function generateStaticParams() {
  return identityIds().map((id) => ({ id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const id = decodeURIComponent((await params).id);
  return { title: `${manager(id).name} card` };
}

export default async function CardPage({ params }: { params: Promise<{ id: string }> }) {
  const id = decodeURIComponent((await params).id);
  const c = cardOf(id);
  return (
    <>
      <PageTitle title={`${c.name} card`} sub="Tap the card to flip it." />
      <div className="mt-6 flex flex-col items-center gap-4">
        <IdentityFlip front={<CardFront c={c} />} back={<CardBack c={c} />} />
        <div className="flex flex-wrap justify-center gap-4 text-sm">
          <a href={`/og/card/${encodeURIComponent(id)}`} download={`${c.name}-card.png`} className="rounded-md bg-bulb px-4 py-2 font-semibold text-turf">
            Download card
          </a>
          <Link href={`/lore/${encodeURIComponent(id)}`} className="self-center text-bulb hover:underline">
            Read the lore
          </Link>
          <Link href="/cards" className="self-center text-fog hover:text-bulb">
            All cards
          </Link>
        </div>
      </div>
      <Plain>
        <p>The front shows the archetype from the Personalities page. The back is lifetime numbers. Signature player is the player who scored the most points while in this manager&apos;s starting lineup.</p>
      </Plain>
    </>
  );
}
