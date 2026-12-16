export const f1 = (n: number) => n.toFixed(1);
export const f2 = (n: number) => n.toFixed(2);
export const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
export const rec = (w: number, l: number, t = 0) => (t ? `${w}-${l}-${t}` : `${w}-${l}`);
export const signed = (n: number, d = 1) => {
  const v = Number(n.toFixed(d));
  return `${v > 0 ? "+" : ""}${v.toFixed(d)}`;
};
export const when = (ms: number) =>
  new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" });
