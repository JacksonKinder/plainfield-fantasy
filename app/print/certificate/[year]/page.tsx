import Link from "next/link";
import { certificate } from "@/lib/keepsake";
import { getModel } from "@/lib/league";
import { f1, f2 } from "@/lib/format";
import { Plain } from "@/components/ui";
import { KeepsakePrintButton } from "@/components/KeepsakePrintButton";
import { KeepsakeStyles } from "@/components/KeepsakeStyles";

export const dynamicParams = false;
export function generateStaticParams() {
  return getModel()
    .seasons.filter((s) => s.complete && s.champion)
    .map((s) => ({ year: String(s.year) }));
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  return { title: `${year} champion certificate` };
}

const css = `
.cert { background: #fbf6e6; color: #2a2418; }
.cert .gold { color: #8a5a00; }
.cert .cb { border-color: #b8860b; }
@media print {
  .cert { height: 7.4in; width: 100%; }
  .cert .gold { color: #8a5a00 !important; }
  .cert .cb { border-color: #b8860b !important; }
}
`;

export default async function Certificate({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  const c = certificate(year)!;
  return (
    <div className="kp">
      <KeepsakeStyles landscape />
      <style>{css}</style>
      <div className="print:hidden">
        <p className="pt-8 text-sm text-fog">
          <Link href="/print" className="underline hover:text-bulb">
            Print center
          </Link>
        </p>
        <Plain>
          <p>
            A landscape certificate for the {year} champion. Press Save as PDF and choose landscape paper if your browser does not pick it for you.
            Sign and date it by hand.
          </p>
        </Plain>
      </div>
      <KeepsakePrintButton />

      <div className="kp-page cert mx-auto mt-6 max-w-5xl rounded-sm border-[10px] border-double cb p-2 sm:p-3 print:max-w-none">
        <div className="cb flex h-full min-h-[30rem] flex-col items-center justify-between border-2 px-4 py-8 text-center sm:px-12 sm:py-10 print:min-h-0">
          <div>
            <p className="gold text-sm uppercase tracking-[0.3em]">Plainfield Fantasy</p>
            <h1 className="display mt-2 text-4xl sm:text-6xl">Certificate of championship</h1>
            <p className="gold mt-1 text-2xl sm:text-3xl">{year} season</p>
          </div>
          <div className="my-6">
            <p className="italic">This certifies that</p>
            <p className="display mt-2 break-words text-5xl sm:text-7xl">{c.managerName}</p>
            <p className="mt-2 break-words text-2xl sm:text-3xl">
              of <span className="font-semibold">{c.teamName}</span>
            </p>
            <p className="mx-auto mt-4 max-w-[48ch] text-lg">
              won the {year} league title with a <span className="num font-semibold">{c.record}</span> record and{" "}
              <span className="num font-semibold">{f1(c.pf)}</span> points
              {c.final ? (
                <>
                  , taking the final <span className="num font-semibold">{f2(c.final.pts)}</span> to <span className="num">{f2(c.final.oppPts)}</span> over{" "}
                  {c.final.oppTeam}
                </>
              ) : null}
              .
            </p>
          </div>
          <div className="grid w-full grid-cols-1 gap-8 sm:grid-cols-2 print:grid-cols-2">
            <div className="cb border-t-2 pt-1 text-sm">Date</div>
            <div className="cb border-t-2 pt-1 text-sm">Commissioner signature</div>
          </div>
        </div>
      </div>
    </div>
  );
}
