"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { focusRing } from "@/components/chrome/focus";
import { runQuery, toCsv, type PlaygroundManifest, type QueryResult } from "@/lib/playground/duckdb";
import { SAMPLE_QUERIES } from "@/lib/playground/sample-queries";
import { CodeEditor } from "./code-editor";
import { QuickChart } from "./quick-chart";
import { ResultsTable } from "./results-table";

const HASH_PREFIX = "#sql=";

function encodeSql(sql: string) {
  return btoa(String.fromCharCode(...new TextEncoder().encode(sql))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeSql(value: string) {
  try {
    const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
    return new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
  } catch {
    return null;
  }
}

export const buttonClass = `rounded-lg border border-line-strong px-3 py-1.5 text-xs font-medium text-fg-1 transition-colors hover:border-signal/60 hover:text-fg-1 disabled:opacity-40 ${focusRing}`;

/** SQL from a shared `#sql=` link, or null when the page was opened without one. */
function sharedSqlFromHash(): string | null {
  if (typeof window === "undefined" || !window.location.hash.startsWith(HASH_PREFIX)) return null;
  return decodeSql(window.location.hash.slice(HASH_PREFIX.length));
}

export function SqlTab({ manifest }: { manifest: PlaygroundManifest }) {
  const t = useTranslations("Playground");
  const [sharedSql] = useState(sharedSqlFromHash);
  const [query, setQuery] = useState(() => sharedSql ?? SAMPLE_QUERIES[0]!.sql);
  const [result, setResult] = useState<QueryResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [view, setView] = useState<"table" | "chart">("table");
  const [copied, setCopied] = useState(false);

  const schema = useMemo(
    () => Object.fromEntries(manifest.tables.map((table) => [table.name, table.columns.map((c) => c.name)])),
    [manifest],
  );

  const run = useCallback(
    async (sqlText?: string) => {
      setRunning(true);
      setError(null);
      try {
        setResult(await runQuery(sqlText ?? query));
      } catch (e) {
        setResult(null);
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setRunning(false);
      }
    },
    [query],
  );

  useEffect(() => {
    // Run the built-in example once on mount. A query from a shared link is only loaded into the
    // editor: it can read remote URLs or run for a long time, so the visitor has to press Run.
    if (sharedSql !== null) return;
    const timer = setTimeout(() => void run(), 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}${window.location.search}${HASH_PREFIX}${encodeSql(query)}`;
    window.history.replaceState(null, "", url);
    await navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const download = () => {
    if (!result) return;
    const blob = new Blob([toCsv(result)], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "f1lab-query.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_16rem]">
      <div className="grid min-w-0 gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-xs text-fg-2">
            {t("samples")}
            <select
              className="max-w-[16rem] rounded-lg border border-line-strong bg-ink-0/70 px-2 py-1 text-xs text-fg-1"
              defaultValue=""
              onChange={(event) => {
                const sample = SAMPLE_QUERIES.find((s) => s.id === event.target.value);
                if (sample) {
                  setQuery(sample.sql);
                  void run(sample.sql);
                }
              }}
            >
              <option value="" disabled>
                {t("chooseSample")}
              </option>
              {SAMPLE_QUERIES.map((sample) => (
                <option key={sample.id} value={sample.id}>
                  {t(`samples_.${sample.id}` as "samples_.mostWins")}
                </option>
              ))}
            </select>
          </label>
          <div className="ms-auto flex flex-wrap gap-2">
            <button type="button" className={buttonClass} onClick={share}>
              {copied ? t("copied") : t("share")}
            </button>
            <button type="button" className={buttonClass} onClick={download} disabled={!result}>
              {t("downloadCsv")}
            </button>
            <button
              type="button"
              onClick={() => void run()}
              disabled={running}
              className={`rounded-lg bg-signal px-4 py-1.5 text-xs text-fg-1 hover:bg-signal-ink disabled:opacity-50 font-semibold ${focusRing}`}
            >
              {running ? t("running") : t("run")}
            </button>
          </div>
        </div>
        <CodeEditor value={query} onChange={setQuery} onRun={() => void run()} schema={schema} label={t("editorLabel")} />
        <p className="text-[11px] text-fg-3">{t("editorHint")}</p>

        {error ? (
          <pre role="alert" dir="ltr" className="whitespace-pre-wrap rounded-xl border border-signal/40 bg-signal/10 p-3 text-xs text-signal-ink">
            {error}
          </pre>
        ) : null}

        {result ? (
          <section className="grid gap-2">
            <div className="flex flex-wrap items-center gap-3 text-xs text-fg-2">
              <span>{t("rowsInfo", { rows: result.rowCount, ms: result.ms })}</span>
              {result.truncated ? <span className="text-caution">{t("truncated", { max: result.rows.length })}</span> : null}
              <div className="ms-auto flex gap-1" role="group" aria-label={t("viewAs")}>
                {(["table", "chart"] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={view === v}
                    onClick={() => setView(v)}
                    className={`rounded-md px-2 py-1 font-medium ${view === v ? "bg-ink-4 text-fg-1" : "text-fg-2 hover:text-fg-1"} ${focusRing}`}
                  >
                    {t(v === "table" ? "viewTable" : "viewChart")}
                  </button>
                ))}
              </div>
            </div>
            {view === "table" ? <ResultsTable result={result} label={t("resultsLabel")} /> : <QuickChart key={result.columns.join()} result={result} />}
          </section>
        ) : null}
      </div>

      <aside className="min-w-0 rounded-2xl border border-line bg-ink-0/50 p-3 text-xs" aria-label={t("schema")}>
        <h3 className="mb-2 font-medium text-fg-2">{t("schema")}</h3>
        <ul className="grid gap-1" dir="ltr">
          {manifest.tables.map((table) => (
            <li key={table.name}>
              <details>
                <summary className="cursor-pointer text-fg-1 hover:text-fg-1">
                  {table.name} <span className="text-fg-3">{table.rows.toLocaleString("en")}</span>
                </summary>
                <ul className="ms-3 mt-1 grid gap-0.5 text-fg-3">
                  {table.columns.map((column) => (
                    <li key={column.name}>
                      {column.name} <span className="text-fg-3">{column.type.toLowerCase()}</span>
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[11px] text-fg-3">{t("dataVersion", { version: manifest.version, release: manifest.f1dbRelease ?? "?" })}</p>
      </aside>
    </div>
  );
}
