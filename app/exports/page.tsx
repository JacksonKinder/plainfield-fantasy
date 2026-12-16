import { exportTables } from "@/lib/exports";
import { Plain, PageTitle } from "@/components/ui";

export const metadata = { title: "Downloads" };

export default function Exports() {
  const names = Object.keys(exportTables());
  return (
    <>
      <PageTitle title="Downloads" sub="Take the data with you." />
      <Plain>
        <p>
          Every table here is free to download as a spreadsheet file (CSV, opens in Excel or Google Sheets) or as JSON for anyone who wants to build their own charts.
          Files are rebuilt whenever the site updates.
        </p>
      </Plain>
      <ul className="mt-6 grid gap-2 sm:grid-cols-2">
        {names.map((n) => (
          <li key={n} className="flex items-center justify-between rounded-md border border-chalk/10 bg-pitch/60 px-4 py-2">
            <span className="font-semibold">{n}</span>
            <span className="flex gap-3 text-sm">
              <a className="text-bulb underline" href={`/export/${n}.csv`}>CSV</a>
              <a className="text-bulb underline" href={`/export/${n}.json`}>JSON</a>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
