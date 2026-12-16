import { exportTables, toCsv } from "@/lib/exports";

export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams() {
  return Object.keys(exportTables()).flatMap((n) => [{ file: `${n}.csv` }, { file: `${n}.json` }]);
}

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const file = (await params).file;
  const name = file.replace(/\.(csv|json)$/, "");
  const rows = exportTables()[name] ?? [];
  const csv = file.endsWith(".csv");
  return new Response(csv ? toCsv(rows) : JSON.stringify(rows, null, 2), {
    headers: { "Content-Type": csv ? "text/csv; charset=utf-8" : "application/json", "Content-Disposition": `attachment; filename="plainfield-${file}"` },
  });
}
