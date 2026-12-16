import Link from "next/link";
import { archive } from "@/lib/gazette";
import { PageTitle, Plain, Section } from "@/components/ui";
import { GazetteMethod } from "@/components/GazetteSheet";

export const metadata = { title: "The Plainfield Gazette" };

export default function GazetteArchive() {
  const seasons = archive();
  return (
    <>
      <PageTitle title="The Plainfield Gazette" sub="A newspaper front page for every week, written from the real scores and moves." />
      <Plain>
        <p>Every edition below is listed with its lead headline. Open one to read the full front page.</p>
        <GazetteMethod />
      </Plain>
      {[...seasons].reverse().map((s) => (
        <Section key={s.year} title={String(s.year)}>
          <ol className="grid grid-cols-1 gap-x-8 gap-y-1 md:grid-cols-2">
            {s.editions.map((ed) => (
              <li key={ed.week}>
                <Link
                  href={`/gazette/${s.year}/${ed.week}`}
                  className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-3 border-b border-chalk/10 py-2 hover:text-bulb"
                >
                  <span className="num text-sm text-fog">Week {ed.week}</span>
                  <span className="min-w-0 break-words">
                    {ed.headline}
                    {ed.round !== "Regular season" && <span className="ml-2 text-sm text-fog">{ed.round}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </Section>
      ))}
    </>
  );
}
