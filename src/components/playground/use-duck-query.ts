"use client";

import { useEffect, useState } from "react";
import { runQuery, type QueryResult } from "@/lib/playground/duckdb";

/** Runs a read-only DuckDB query whenever `sql` changes; null sql skips. */
export function useDuckQuery(sql: string | null) {
  const [state, setState] = useState<{ sql: string | null; data: QueryResult | null; error: string | null }>({
    sql: null,
    data: null,
    error: null,
  });
  useEffect(() => {
    if (sql === null) return;
    let cancelled = false;
    runQuery(sql, 200_000)
      .then((data) => !cancelled && setState({ sql, data, error: null }))
      .catch((e: unknown) => !cancelled && setState({ sql, data: null, error: e instanceof Error ? e.message : String(e) }));
    return () => {
      cancelled = true;
    };
  }, [sql]);
  const current = state.sql === sql;
  return {
    data: current ? state.data : null,
    error: current ? state.error : null,
    loading: sql !== null && !current,
  };
}

/** Escapes a value for a SQL string literal. */
export function sqlString(value: string) {
  return `'${value.replace(/'/g, "''")}'`;
}

export function sqlInt(value: number) {
  return String(Math.trunc(Number(value)) || 0);
}
