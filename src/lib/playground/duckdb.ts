"use client";

import type { AsyncDuckDB, AsyncDuckDBConnection } from "@duckdb/duckdb-wasm";

export type ManifestTable = {
  name: string;
  file: string;
  rows: number;
  bytes: number;
  columns: Array<{ name: string; type: string }>;
};

export type PlaygroundManifest = {
  version: string;
  generatedAt: string;
  f1dbRelease: string | null;
  tables: ManifestTable[];
};

export type QueryResult = {
  columns: string[];
  rows: Array<Record<string, unknown>>;
  rowCount: number;
  truncated: boolean;
  ms: number;
};

export const MAX_RESULT_ROWS = 5000;

/** Public origin of the Parquet files: object storage when configured, else this site. */
export function dataBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_DATA_BASE_URL?.trim().replace(/\/+$/, "");
  return configured ? `${configured}/playground-data` : `${window.location.origin}/playground-data`;
}

type Session = { db: AsyncDuckDB; conn: AsyncDuckDBConnection; manifest: PlaygroundManifest };
let session: Promise<Session> | null = null;

/** Starts DuckDB-WASM once per page, registers every Parquet table as a view. */
export function getPlaygroundSession(): Promise<Session> {
  session ??= (async () => {
    const duckdb = await import("@duckdb/duckdb-wasm");
    const origin = window.location.origin;
    const bundle = await duckdb.selectBundle({
      mvp: { mainModule: `${origin}/duckdb/duckdb-mvp.wasm`, mainWorker: `${origin}/duckdb/duckdb-browser-mvp.worker.js` },
      eh: { mainModule: `${origin}/duckdb/duckdb-eh.wasm`, mainWorker: `${origin}/duckdb/duckdb-browser-eh.worker.js` },
    });
    const worker = new Worker(bundle.mainWorker!);
    const db = new duckdb.AsyncDuckDB(new duckdb.VoidLogger(), worker);
    await db.instantiate(bundle.mainModule, bundle.pthreadWorker);

    const base = dataBaseUrl();
    const response = await fetch(`${base}/manifest.json`, { cache: "no-cache" });
    if (!response.ok) throw new Error(`Playground data not found (${response.status})`);
    const manifest = (await response.json()) as PlaygroundManifest;

    const conn = await db.connect();
    for (const table of manifest.tables) {
      const fileName = `${table.name}.parquet`;
      await db.registerFileURL(fileName, `${base}/${table.file}`, duckdb.DuckDBDataProtocol.HTTP, false);
      await conn.query(`CREATE OR REPLACE VIEW ${table.name} AS SELECT * FROM read_parquet('${fileName}')`);
    }
    return { db, conn, manifest };
  })();
  session.catch(() => {
    session = null;
  });
  return session;
}

function plain(value: unknown): unknown {
  if (typeof value === "bigint") {
    return value <= BigInt(Number.MAX_SAFE_INTEGER) && value >= BigInt(Number.MIN_SAFE_INTEGER) ? Number(value) : value.toString();
  }
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (value && typeof value === "object" && "toJSON" in value && typeof value.toJSON === "function") return value.toJSON();
  return value;
}

/** Runs SQL and returns plain JS rows (BigInt -> number, dates -> ISO). */
export async function runQuery(sql: string, maxRows = MAX_RESULT_ROWS): Promise<QueryResult> {
  const { conn } = await getPlaygroundSession();
  const started = performance.now();
  const table = await conn.query(sql);
  const columns = table.schema.fields.map((field) => field.name);
  const all = table.toArray();
  const rows = all.slice(0, maxRows).map((row) => {
    const record: Record<string, unknown> = {};
    const json = row.toJSON() as Record<string, unknown>;
    for (const column of columns) record[column] = plain(json[column]);
    return record;
  });
  return { columns, rows, rowCount: all.length, truncated: all.length > maxRows, ms: Math.round(performance.now() - started) };
}

export function toCsv(result: Pick<QueryResult, "columns" | "rows">): string {
  const escape = (value: unknown) => {
    const text = value === null || value === undefined ? "" : String(value);
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return [result.columns.join(","), ...result.rows.map((row) => result.columns.map((c) => escape(row[c])).join(","))].join("\n");
}
