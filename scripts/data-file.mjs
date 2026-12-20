// Writes a data file only when its contents change, so a refresh that finds nothing new makes no commit and no deploy.
// `generatedAt` is stamped here and left out of the comparison. When nothing changed, the old file and its timestamp
// stay, unless that timestamp is older than `renewAfterMs`: then only the timestamp is renewed, so the site's
// "League data updated" badge does not turn amber while the refresh is working.
import fs from "node:fs";

/** @returns {"written" | "unchanged" | "renewed"} */
export function writeDataFile(file, data, { now = new Date(), renewAfterMs = Infinity } = {}) {
  let old = null;
  try {
    old = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    old = null;
  }
  let result = "written";
  if (old && typeof old === "object") {
    const { generatedAt, ...rest } = old;
    if (JSON.stringify(rest) === JSON.stringify(data)) {
      if (now.getTime() - Date.parse(generatedAt) < renewAfterMs) return "unchanged";
      result = "renewed";
    }
  }
  fs.writeFileSync(file, JSON.stringify({ generatedAt: now.toISOString(), ...data }));
  return result;
}
