"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { CHART_GRID_LINE, CHART_TEXT, EChart, SERIES_COLORS, baseTooltip } from "@/components/charts/echart";
import type { QueryResult } from "@/lib/playground/duckdb";

const isNumeric = (rows: QueryResult["rows"], column: string) =>
  rows.length > 0 && rows.slice(0, 50).every((row) => row[column] === null || typeof row[column] === "number");

/** Minimal chart builder: one category / x column and up to eight numeric series. */
export function QuickChart({ result }: { result: QueryResult }) {
  const t = useTranslations("Playground");
  const numeric = result.columns.filter((c) => isNumeric(result.rows, c));
  const [x, setX] = useState(result.columns[0] ?? "");
  const [ys, setYs] = useState<string[]>(numeric.filter((c) => c !== result.columns[0]).slice(0, 1));
  const [kind, setKind] = useState<"bar" | "line">("bar");

  const option = useMemo(
    () => ({
      color: [...SERIES_COLORS],
      animation: false,
      grid: { left: 56, right: 24, top: 36, bottom: 56 },
      legend: { top: 0, textStyle: { color: CHART_TEXT.secondary } },
      tooltip: { ...baseTooltip(), trigger: "axis" },
      xAxis: {
        type: "category",
        data: result.rows.map((row) => String(row[x] ?? "")),
        axisLabel: { color: CHART_TEXT.muted, rotate: result.rows.length > 12 ? 45 : 0 },
        axisLine: { lineStyle: { color: CHART_GRID_LINE } },
      },
      yAxis: { type: "value", axisLabel: { color: CHART_TEXT.muted }, splitLine: { lineStyle: { color: CHART_GRID_LINE } } },
      series: ys.slice(0, SERIES_COLORS.length).map((y) => ({
        name: y,
        type: kind,
        data: result.rows.map((row) => row[y] as number | null),
        showSymbol: false,
        lineStyle: { width: 2 },
        barMaxWidth: 28,
        itemStyle: { borderRadius: kind === "bar" ? [4, 4, 0, 0] : 0 },
      })),
    }),
    [result, x, ys, kind],
  );

  if (numeric.length === 0) return <p className="text-xs text-white/55">{t("chartNeedsNumbers")}</p>;

  const select = "rounded-lg border border-white/15 bg-black/40 px-2 py-1 text-xs text-white";
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-3 text-xs text-white/70" dir="ltr">
        <label className="flex items-center gap-1.5">
          {t("chartX")}
          <select className={select} value={x} onChange={(e) => setX(e.target.value)}>
            {result.columns.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="sr-only">{t("chartY")}</legend>
          <span>{t("chartY")}</span>
          {numeric.map((c) => (
            <label key={c} className="flex items-center gap-1">
              <input
                type="checkbox"
                checked={ys.includes(c)}
                onChange={(e) => setYs((cur) => (e.target.checked ? [...cur, c].slice(0, SERIES_COLORS.length) : cur.filter((v) => v !== c)))}
              />
              {c}
            </label>
          ))}
        </fieldset>
        <label className="flex items-center gap-1.5">
          {t("chartType")}
          <select className={select} value={kind} onChange={(e) => setKind(e.target.value as "bar" | "line")}>
            <option value="bar">{t("chartBar")}</option>
            <option value="line">{t("chartLine")}</option>
          </select>
        </label>
      </div>
      {ys.length > 0 ? <EChart option={option} height={360} ariaLabel={t("chartLabel", { x, y: ys.join(", ") })} /> : null}
    </div>
  );
}
