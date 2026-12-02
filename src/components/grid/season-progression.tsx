"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { CHART_GRID_LINE, CHART_TEXT, EChart, SERIES_COLORS, baseTooltip } from "@/components/charts/echart";
import type { CalendarRace, ProgressionSeries } from "@/lib/grid/season-calendar";

type SeasonProgressionProps = {
  year: number;
  races: CalendarRace[];
  progression: ProgressionSeries[];
};

export function SeasonProgression({ year, races, progression }: SeasonProgressionProps) {
  const t = useTranslations("Grid");

  const option = useMemo(() => {
    const rounds = races.slice(0, progression[0]?.points.length ?? 0).map((race) => race.grandPrixAbbreviation);
    return {
      color: [...SERIES_COLORS],
      animation: !(typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches),
      animationDuration: 1600,
      animationEasing: "cubicOut" as const,
      grid: { left: 44, right: 72, top: 48, bottom: 32 },
      legend: {
        top: 0,
        type: "scroll",
        textStyle: { color: CHART_TEXT.secondary },
        inactiveColor: "rgba(255,255,255,0.25)",
      },
      tooltip: { ...baseTooltip(), trigger: "axis", order: "valueDesc", axisPointer: { type: "line" } },
      xAxis: {
        type: "category",
        data: rounds,
        boundaryGap: false,
        axisLabel: { color: CHART_TEXT.muted },
        axisLine: { lineStyle: { color: CHART_GRID_LINE } },
      },
      yAxis: {
        type: "value",
        axisLabel: { color: CHART_TEXT.muted },
        splitLine: { lineStyle: { color: CHART_GRID_LINE } },
      },
      series: progression.map((entry) => ({
        name: entry.driver.abbreviation || entry.driver.name,
        type: "line",
        data: entry.points,
        showSymbol: false,
        symbolSize: 8,
        lineStyle: { width: 2 },
        connectNulls: false,
        endLabel: { show: true, formatter: "{a}", color: CHART_TEXT.secondary, fontSize: 11 },
        emphasis: { focus: "series" },
      })),
    };
  }, [races, progression]);

  if (progression.length === 0) {
    return <p className="text-sm text-fg-2">{t("noProgression")}</p>;
  }

  return <EChart option={option} height={420} ariaLabel={t("progressionChartLabel", { year })} />;
}
