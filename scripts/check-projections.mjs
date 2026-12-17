// Sanity-checks data/sdb-week.json and data/muffed.json after a refresh. Exits 1 with a list of problems.
// Usage: node scripts/check-projections.mjs
import fs from "node:fs";

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../data/${f}`, import.meta.url), "utf8"));
const sdb = read("sdb-week.json");
const muffed = read("muffed.json");
const bad = [];

if (!Number.isInteger(sdb.week) || sdb.week < 1 || sdb.week > 18) bad.push(`week ${sdb.week} is not 1 to 18`);
if (!Number.isFinite(Date.parse(sdb.asOf))) bad.push("asOf is not a date");
const need = { QB: 10, RB: 10, WR: 10, TE: 8 };
for (const [pos, min] of Object.entries(need)) {
  const rows = sdb.positions?.[pos];
  if (!Array.isArray(rows) || rows.length < min) { bad.push(`${pos}: expected at least ${min} rows`); continue; }
  const names = new Set();
  rows.forEach((r, i) => {
    const [rank, name, team, opp, points, expected, floor, ceiling, , slug] = r;
    if (rank !== i + 1) bad.push(`${pos} row ${i + 1}: rank is ${rank}`);
    if (names.has(name)) bad.push(`${pos}: duplicate ${name}`);
    names.add(name);
    if (![name, team, opp, slug].every((v) => typeof v === "string" && v)) bad.push(`${pos} ${name}: missing text field`);
    if (![points, expected, floor, ceiling].every(Number.isFinite)) bad.push(`${pos} ${name}: a number is missing`);
    else {
      if (expected > points + 1e-9) bad.push(`${pos} ${name}: expected is above projected`);
      if (floor > ceiling) bad.push(`${pos} ${name}: floor is above ceiling`);
    }
  });
}
if (!sdb.attribution || !sdb.links?.length) bad.push("attribution or links missing");
for (let id = 1; id <= 12; id++) {
  const r = muffed.rosters?.[String(id)];
  if (!Array.isArray(r) || r.length < 10) bad.push(`muffed roster ${id}: missing or short`);
  else if (r.some((p) => p.note && !/\(.*\)\.$/.test(p.note))) bad.push(`muffed roster ${id}: a note is not a verbatim Muffed sentence`);
}
if (!muffed.citation?.includes("{covered}")) bad.push("muffed citation template changed");

if (bad.length) {
  console.error(bad.join("\n"));
  process.exit(1);
}
console.log(`ok: week ${sdb.week}, as of ${sdb.asOf}; rosters as of ${muffed.asOf}`);
