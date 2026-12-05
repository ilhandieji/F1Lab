import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { readCsv } from "./csv.mjs";
import { createHttpClient } from "./http.mjs";

export const JOLPICA_DUMP_URL = "https://api.jolpi.ca/data/dumps/download/delayed/?dump_type=csv";

function unzip(zipPath, dir) {
  return new Promise((resolve, reject) => {
    const child = spawn("unzip", ["-q", "-o", zipPath, "-d", dir], { stdio: "inherit" });
    child.on("error", reject);
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`unzip exited ${code}`))));
  });
}

/**
 * Downloads (or reuses `zipPath`) and unpacks the Jolpica CSV dump into a temp folder.
 * Returns helpers to read its tables and a cleanup function.
 */
export async function openJolpicaDump(zipPath) {
  const dir = await mkdtemp(path.join(tmpdir(), "jolpica-"));
  let zip = zipPath ? path.resolve(zipPath) : null;
  if (!zip) {
    console.log("Downloading Jolpica CSV dump...");
    const http = createHttpClient({ minIntervalMs: 0, timeoutMs: 600_000 });
    zip = path.join(dir, "jolpica.zip");
    await writeFile(zip, await http.buffer(JOLPICA_DUMP_URL));
  }
  await unzip(zip, dir);
  const file = (name) => path.join(dir, `formula_one_${name}.csv`);
  return {
    file,
    rows: (name) => readCsv(file(name)),
    async table(name, key = "id") {
      const map = new Map();
      for await (const row of readCsv(file(name))) map.set(row[key], row);
      return map;
    },
    cleanup: () => rm(dir, { recursive: true, force: true }),
  };
}

/** Lower-case ASCII name key so "Pérez" and "perez" match. */
export function nameKey(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}
