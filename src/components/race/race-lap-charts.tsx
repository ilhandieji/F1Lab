"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { CHART_GRID_LINE, CHART_TEXT, EChart, SERIES_COLORS, baseTooltip } from "@/components/charts/echart";
import { focusRing } from "@/components/chrome/focus";
import type { NeutralisationPeriod } from "@/lib/race/neutralisation";
import type { LapSeries, RaceLapData } from "@/lib/race/race-laps";

const MAX_HIGHLIGHT = SERIES_COLORS.length;
const MUTED_LINE = "rgba(255,255,255,0.14)";
const BAND_COLORS: Record<NeutralisationPeriod["kind"], string> = {
  SC: "rgba(201,133,0,0.16)",
  VSC: "rgba(201,133,0,0.09)",
  RED: "rgba(230,103,103,0.18)",
};

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function cumulativeGaps(series: LapSeries[], totalLaps: number) {
  const totals = series.map((s) => {
    let sum = 0;
    return s.lapTimesMs.map((ms) => (ms === null ? null : (sum += ms)));
  });
  const leader = Array.from({ length: totalLaps }, (_, lap) => {
    const values = totals.map((t) => t[lap]).filter((v): v is number => v !== null);
    return values.length ? Math.min(...values) : null;
  });
  return totals.map((t) => t.map((v, lap) => (v === null || leader[lap] === null ? null : Math.round((v - leader[lap]!) / 10) / 100)));
}

export function RaceLapCharts({ data }: { data: RaceLapData }) {
  const t = useTranslations("Race");
  const laps = useMemo(() => Array.from({ length: data.totalLaps }, (_, i) => i + 1), [data.totalLaps]);
  // Colour slots are assigned in selection order and stay with the driver while selected.
  const [selected, setSelected] = useState<string[]>(() => data.series.slice(0, 5).map((s) => s.driver.id));
  const colorOf = (id: string) => {
    const index = selected.indexOf(id);
    return index === -1 ? null : SERIES_COLORS[index];
  };
  const toggle = (id: string) =>
    setSelected((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : current.length >= MAX_HIGHLIGHT ? current : [...current, id],
    );

  const markArea = useMemo(
    () => ({
      silent: true,
      data: data.neutralisations.map((p) => [
        { xAxis: String(p.fromLap), itemStyle: { color: BAND_COLORS[p.kind] }, name: t(p.kind === "SC" ? "sc" : p.kind === "VSC" ? "vsc" : "red") },
        { xAxis: String(p.toLap) },
      ]),
      label: { color: CHART_TEXT.muted, fontSize: 10, position: "insideTop" },
    }),
    [data.neutralisations, t],
  );

  const gaps = useMemo(() => cumulativeGaps(data.series, data.totalLaps), [data]);

  const baseAxes = (yName: string, inverse = false) => ({
    grid: { left: 48, right: 56, top: 24, bottom: 36 },
    tooltip: { ...baseTooltip(), trigger: "axis", order: inverse ? "valueAsc" : "valueAsc" },
    xAxis: {
      type: "category",
      data: laps.map(String),
      name: t("lap"),
      nameLocation: "middle",
      nameGap: 24,
      nameTextStyle: { color: CHART_TEXT.muted },
      axisLabel: { color: CHART_TEXT.muted },
      axisLine: { lineStyle: { color: CHART_GRID_LINE } },
    },
    yAxis: {
      type: "value",
      inverse,
      name: yName,
      nameTextStyle: { color: CHART_TEXT.muted },
      axisLabel: { color: CHART_TEXT.muted },
      splitLine: { lineStyle: { color: CHART_GRID_LINE } },
      scale: !inverse,
      ...(inverse ? { min: 1, interval: 1 } : {}),
    },
  });

  const positionOption = useMemo(
    () => ({
      ...baseAxes("", true),
      // Lines draw in from the start like a replay; skipped when the user prefers less motion.
      animation: !prefersReducedMotion(),
      animationDuration: 1400,
      animationEasing: "cubicOut" as const,
      series: data.series.map((s, index) => {
        const color = colorOf(s.driver.id);
        return {
          name: s.driver.abbreviation || s.driver.name,
          type: "line",
          data: s.positions,
          showSymbol: false,
          z: color ? 3 : 1,
          lineStyle: { width: color ? 2 : 1, color: color ?? MUTED_LINE },
          itemStyle: { color: color ?? MUTED_LINE },
          endLabel: color ? { show: true, formatter: "{a}", color: CHART_TEXT.secondary, fontSize: 11 } : undefined,
          emphasis: { focus: "series" },
          ...(index === 0 ? { markArea } : {}),
        };
      }),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, selected, markArea],
  );

  const selectedSeries = data.series.filter((s) => selected.includes(s.driver.id));

  const gapOption = useMemo(
    () => ({
      ...baseAxes(t("gapSeconds")),
      animation: false,
      series: selectedSeries.map((s, i) => ({
        name: s.driver.abbreviation || s.driver.name,
        type: "line",
        data: gaps[data.series.indexOf(s)],
        showSymbol: false,
        lineStyle: { width: 2, color: colorOf(s.driver.id) },
        itemStyle: { color: colorOf(s.driver.id) },
        endLabel: { show: true, formatter: "{a}", color: CHART_TEXT.secondary, fontSize: 11 },
        ...(i === 0 ? { markArea } : {}),
      })),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, selected, gaps, markArea],
  );

  const lapTimeOption = useMemo(() => {
    const all = selectedSeries.flatMap((s) => s.lapTimesMs).filter((v): v is number => v !== null).sort((a, b) => a - b);
    // Clip pit and safety-car laps so racing laps stay readable.
    const cap = all.length ? all[Math.floor(all.length * 0.9)]! * 1.08 : undefined;
    return {
      ...baseAxes(t("lapTimeSeconds")),
      animation: false,
      yAxis: { ...baseAxes(t("lapTimeSeconds")).yAxis, max: cap ? Math.ceil(cap / 1000) : undefined },
      series: selectedSeries.map((s, i) => ({
        name: s.driver.abbreviation || s.driver.name,
        type: "line",
        data: s.lapTimesMs.map((ms) => (ms === null ? null : ms / 1000)),
        showSymbol: false,
        connectNulls: false,
        lineStyle: { width: 2, color: colorOf(s.driver.id) },
        itemStyle: { color: colorOf(s.driver.id) },
        ...(i === 0 ? { markArea } : {}),
      })),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, selected, markArea]);

  return (
    <div className="grid gap-5">
      <fieldset>
        <legend className="mb-2 text-xs font-medium text-fg-2">
          {t("selectDrivers", { max: MAX_HIGHLIGHT })}
        </legend>
        <div className="flex flex-wrap gap-1.5" dir="ltr">
          {data.series.map((s) => {
            const color = colorOf(s.driver.id);
            const active = color !== null;
            return (
              <button
                key={s.driver.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggle(s.driver.id)}
                title={s.driver.name}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold transition ${focusRing} ${
                  active ? "border-line-strong text-fg-1" : "border-line text-fg-3 hover:text-fg-1"
                }`}
              >
                <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: color ?? MUTED_LINE }} />
                {s.driver.abbreviation || s.driver.name}
              </button>
            );
          })}
        </div>
      </fieldset>

      <ChartBlock title={t("lapChart")}>
        <EChart option={positionOption} height={460} ariaLabel={t("lapChartLabel")} />
      </ChartBlock>
      {selectedSeries.length > 0 ? (
        <div className="grid gap-5 xl:grid-cols-2">
          <ChartBlock title={t("gapChart")}>
            <EChart option={gapOption} height={320} ariaLabel={t("gapChartLabel")} />
          </ChartBlock>
          <ChartBlock title={t("lapTimes")}>
            <EChart option={lapTimeOption} height={320} ariaLabel={t("lapTimesLabel")} />
          </ChartBlock>
        </div>
      ) : null}
      {data.neutralisations.length > 0 ? (
        <ul className="flex flex-wrap gap-3 text-xs text-fg-2">
          {(["SC", "VSC", "RED"] as const)
            .filter((kind) => data.neutralisations.some((p) => p.kind === kind))
            .map((kind) => (
              <li key={kind} className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-3 w-5 rounded-sm border border-line" style={{ background: BAND_COLORS[kind] }} />
                {t(kind === "SC" ? "sc" : kind === "VSC" ? "vsc" : "red")}:{" "}
                {data.neutralisations
                  .filter((p) => p.kind === kind)
                  .map((p) => (p.fromLap === p.toLap ? `L${p.fromLap}` : `L${p.fromLap}–${p.toLap}`))
                  .join(", ")}
              </li>
            ))}
        </ul>
      ) : null}
      <p className="text-xs text-fg-3">{t("lapSource")}</p>
    </div>
  );
}

function ChartBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-ink-0/50 p-3">
      <h3 className="mb-2 text-sm text-fg-1 font-semibold">{title}</h3>
      {children}
    </section>
  );
}
