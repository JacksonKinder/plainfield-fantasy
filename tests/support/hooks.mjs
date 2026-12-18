// Lets tests import lib files the way Next does: extensionless paths and the "@/" alias.
import { pathToFileURL } from "node:url";
import fs from "node:fs";
import path from "node:path";
const root = process.cwd();
export async function resolve(spec, ctx, next) {
  let s = spec;
  if (s.startsWith("@/")) s = pathToFileURL(path.join(root, s.slice(2))).href;
  if ((s.startsWith(".") || s.startsWith("file:")) && !path.extname(s.split("?")[0])) {
    const base = s.startsWith("file:") ? new URL(s) : new URL(s, ctx.parentURL);
    for (const ext of [".ts", ".tsx", "/index.ts"]) {
      const f = base.pathname + ext;
      if (fs.existsSync(decodeURIComponent(f))) return next(pathToFileURL(decodeURIComponent(f)).href, ctx);
    }
  }
  return next(s, ctx);
}
