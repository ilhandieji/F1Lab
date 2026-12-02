/**
 * Copy the DuckDB-WASM bundles into public/duckdb so the Playground loads them from this site
 * (no third-party CDN). Runs before `next dev` and `next build`.
 */
import { copyFile, mkdir, stat } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const dist = path.dirname(require.resolve("@duckdb/duckdb-wasm/dist/duckdb-mvp.wasm"));
const out = path.join(repoRoot, "public/duckdb");
const FILES = ["duckdb-mvp.wasm", "duckdb-eh.wasm", "duckdb-browser-mvp.worker.js", "duckdb-browser-eh.worker.js"];

await mkdir(out, { recursive: true });
for (const file of FILES) {
  const from = path.join(dist, file);
  const to = path.join(out, file);
  const [a, b] = await Promise.all([stat(from), stat(to).catch(() => null)]);
  if (b && b.size === a.size && b.mtimeMs >= a.mtimeMs) continue;
  await copyFile(from, to);
}
console.log(`DuckDB-WASM bundles ready in ${path.relative(repoRoot, out)}`);
