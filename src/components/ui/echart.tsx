"use client";

import { useEffect, useRef } from "react";
import { LineChart, BarChart, ScatterChart } from "echarts/charts";
import {
  GridComponent,
  LegendComponent,
  MarkAreaComponent,
  TooltipComponent,
  DataZoomComponent,
} from "echarts/components";
import * as echarts from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";

echarts.use([
  LineChart,
  BarChart,
  ScatterChart,
  GridComponent,
  LegendComponent,
  TooltipComponent,
  MarkAreaComponent,
  DataZoomComponent,
  CanvasRenderer,
]);

export type EChartOption = echarts.EChartsCoreOption;

type EChartProps = {
  option: EChartOption;
  height?: number | string;
  ariaLabel: string;
  className?: string;
};

/** Canvas ECharts instance that follows its container size. Charts are always LTR. */
export function EChart({ option, height = 360, ariaLabel, className = "" }: EChartProps) {
  const ref = useRef<HTMLDivElement>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const chart = echarts.init(node, null, { renderer: "canvas" });
    chartRef.current = chart;
    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(node);
    return () => {
      observer.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    chartRef.current?.setOption(option, { notMerge: true });
  }, [option]);

  return <div ref={ref} dir="ltr" role="img" aria-label={ariaLabel} className={className} style={{ height, width: "100%" }} />;
}

/** Dark-surface categorical palette (validated, fixed order). Colour follows the entity, never its rank. */
export const SERIES_COLORS = [
  "#3987e5",
  "#d95926",
  "#199e70",
  "#c98500",
  "#d55181",
  "#0ca30c",
  "#9085e9",
  "#e66767",
] as const;

export const CHART_TEXT = { primary: "#f0efec", secondary: "#c3c2b7", muted: "rgba(255,255,255,0.45)" } as const;
export const CHART_GRID_LINE = "rgba(255,255,255,0.08)";

export function baseTooltip() {
  return {
    backgroundColor: "#16161a",
    borderColor: "rgba(255,255,255,0.15)",
    textStyle: { color: CHART_TEXT.primary, fontSize: 12 },
  };
}
