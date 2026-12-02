import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";

/** Splits one CSV line (RFC 4180 quoting, no embedded newlines). */
export function parseCsvLine(line) {
  const fields = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        quoted = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ",") {
      fields.push(field);
      field = "";
    } else {
      field += ch;
    }
  }
  fields.push(field);
  return fields;
}

/** Streams a CSV file as objects keyed by the header row. */
export async function* readCsv(path) {
  const lines = createInterface({ input: createReadStream(path, "utf8"), crlfDelay: Infinity });
  let header = null;
  for await (const line of lines) {
    if (line === "") continue;
    const fields = parseCsvLine(line);
    if (!header) {
      header = fields;
      continue;
    }
    const row = {};
    for (let i = 0; i < header.length; i += 1) row[header[i]] = fields[i] ?? "";
    yield row;
  }
}

/** "00:01:16.29" or "1:16.290" or "76.29" to milliseconds; null when empty or malformed. */
export function durationToMs(value) {
  if (!value) return null;
  const parts = value.split(":").map(Number);
  if (parts.some((p) => !Number.isFinite(p))) return null;
  let seconds = 0;
  for (const part of parts) seconds = seconds * 60 + part;
  return Math.round(seconds * 1000);
}
