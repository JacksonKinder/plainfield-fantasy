// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
// @ts-expect-error plain JS module
import { writeDataFile } from "../scripts/data-file.mjs";

const tmpFile = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), "data-file-")), "x.json");
const read = (f: string) => JSON.parse(fs.readFileSync(f, "utf8"));
const t0 = new Date("2026-12-20T15:00:00Z");
const later = (min: number) => new Date(t0.getTime() + min * 60_000);

test("a new file is written with generatedAt first", () => {
  const f = tmpFile();
  assert.equal(writeDataFile(f, { a: 1 }, { now: t0 }), "written");
  assert.deepEqual(read(f), { generatedAt: t0.toISOString(), a: 1 });
  assert.equal(Object.keys(read(f))[0], "generatedAt");
});

test("unchanged data leaves the file and its timestamp alone, so the refresh commits nothing", () => {
  const f = tmpFile();
  writeDataFile(f, { a: 1, b: [1, 2] }, { now: t0 });
  const before = fs.readFileSync(f, "utf8");
  assert.equal(writeDataFile(f, { a: 1, b: [1, 2] }, { now: later(30), renewAfterMs: 60 * 60_000 }), "unchanged");
  assert.equal(fs.readFileSync(f, "utf8"), before);
});

test("changed data is written with a new timestamp", () => {
  const f = tmpFile();
  writeDataFile(f, { a: 1 }, { now: t0 });
  assert.equal(writeDataFile(f, { a: 2 }, { now: later(5) }), "written");
  assert.deepEqual(read(f), { generatedAt: later(5).toISOString(), a: 2 });
});

test("unchanged data gets only a new timestamp once the old one is too old", () => {
  const f = tmpFile();
  writeDataFile(f, { a: 1 }, { now: t0 });
  assert.equal(writeDataFile(f, { a: 1 }, { now: later(61), renewAfterMs: 60 * 60_000 }), "renewed");
  assert.deepEqual(read(f), { generatedAt: later(61).toISOString(), a: 1 });
});

test("an unreadable old file is replaced", () => {
  const f = tmpFile();
  fs.writeFileSync(f, "{not json");
  assert.equal(writeDataFile(f, { a: 1 }, { now: t0 }), "written");
  assert.deepEqual(read(f), { generatedAt: t0.toISOString(), a: 1 });
});
