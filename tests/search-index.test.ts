import { test } from "node:test";
import assert from "node:assert/strict";
import { GET } from "../app/search-index.json/route";

// Two entries with the same name and address share a list key in the search box, which leaves stale rows on screen.
test("search lists every page once", async () => {
  const items: { label: string; href: string }[] = await GET().json();
  const keys = items.map((i) => i.href + i.label);
  assert.ok(keys.length > 100);
  assert.deepEqual(keys.filter((k, i) => keys.indexOf(k) !== i), []);
});
