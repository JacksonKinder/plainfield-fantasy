import Link from "next/link";
import { getModel } from "@/lib/league";
import { certificate, scoredWeeks } from "@/lib/keepsake";
import { PageTitle, Plain, Section } from "@/components/ui";

export const metadata = { title: "Print center" };

const pill = "rounded-full border border-chalk/20 px-4 py-1.5 hover:border-bulb hover:text-bulb";

export default function PrintIndex() {
  const seasons = getModel().seasons;
  return (
    <>
      <PageTitle title="Print center" sub="One-page newsletters, champion certificates, posters and season books you can print or save as PDF." />
      <Plain>
        <p>
          Open any page below, then press the Save as PDF button on it. Every page is set up to fit on a single sheet of paper, except the season
          book, which prints one page per section.
        </p>
      </Plain>
      {[...seasons].reverse().map((s) => {
        const weeks = scoredWeeks(s.year);
        const cert = certificate(s.year);
        return (
          <Section key={s.year} title={String(s.year)}>
            <ul className="flex flex-wrap gap-2 text-sm">
              <li>
                <Link href={`/keepsake/${s.year}`} className={pill}>
                  Season book
                </Link>
              </li>
              <li>
                <Link href={`/poster/${s.year}`} className={pill}>
                  Poster
                </Link>
              </li>
              {cert && (
                <li>
                  <Link href={`/print/certificate/${s.year}`} className={pill}>
                    Champion certificate
                  </Link>
                </li>
              )}
            </ul>
            <p className="mt-4 text-fog">Weekly newsletters</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {weeks.map((w) => (
                <li key={w}>
                  <Link href={`/print/newsletter/${s.year}/${w}`} className="num block rounded-md border border-chalk/15 px-3 py-1 text-sm hover:border-bulb hover:text-bulb">
                    Week {w}
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        );
      })}
    </>
  );
}
