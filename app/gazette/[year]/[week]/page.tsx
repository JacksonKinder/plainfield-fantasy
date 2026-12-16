import Link from "next/link";
import { edition, gazetteParams, type Edition } from "@/lib/gazette";
import { PageTitle, Plain } from "@/components/ui";
import { GazetteMethod, GazetteSheet } from "@/components/GazetteSheet";
import { GazetteStyles } from "@/components/GazetteStyles";
import { KeepsakePrintButton } from "@/components/KeepsakePrintButton";

export const dynamicParams = false;
export function generateStaticParams() {
  return gazetteParams();
}

export async function generateMetadata({ params }: { params: Promise<{ year: string; week: string }> }) {
  const { year, week } = await params;
  return { title: `Gazette, ${year} week ${week}` };
}

function EditionNav({ e }: { e: Edition }) {
  const pill = "rounded-full border border-chalk/20 px-4 py-1.5 hover:border-bulb hover:text-bulb";
  return (
    <nav aria-label="Editions" className="mt-6 flex flex-wrap items-center gap-2 text-sm print:hidden">
      {e.prev && (
        <Link href={`/gazette/${e.prev.year}/${e.prev.week}`} className={pill}>
          Previous edition: {e.prev.year} week {e.prev.week}
        </Link>
      )}
      <Link href="/gazette" className={pill}>
        All editions
      </Link>
      {e.next && (
        <Link href={`/gazette/${e.next.year}/${e.next.week}`} className={pill}>
          Next edition: {e.next.year} week {e.next.week}
        </Link>
      )}
    </nav>
  );
}

export default async function GazetteEdition({ params }: { params: Promise<{ year: string; week: string }> }) {
  const p = await params;
  const e = edition(Number(p.year), Number(p.week));

  return (
    <>
      <GazetteStyles />
      <div className="print:hidden">
        <PageTitle title={`Gazette, ${e.year} week ${e.week}`} sub="A newspaper front page for the week, written from the real scores and moves." />
        <Plain>
          <GazetteMethod />
        </Plain>
      </div>
      <EditionNav e={e} />
      <KeepsakePrintButton label="Print" />
      <GazetteSheet e={e} />
      <EditionNav e={e} />
    </>
  );
}
