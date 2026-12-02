"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { CHART_GRID_LINE, CHART_TEXT, EChart, SERIES_COLORS, baseTooltip } from "@/components/charts/echart";
import { buildTrace, deltaSeries, pickLap, type CarSample, type TracePoint } from "@/lib/playground/telemetry";
import { buttonClass } from "./sql-tab";
import { useDuckQuery } from "./use-duck-query";

const OPENF1 = "https://api.openf1.org/v1";
const control = "rounded-lg border border-white/15 bg-black/40 px-2 py-1 text-xs text-white";

type OpenF1Driver = { driver_number: number; name_acronym: string; full_name: string };
type Trace = { label: string; lap: number; lapTime: number; points: TracePoint[] };

async function openf1<T>(path: string): Promise<T> {
  const response = await fetch(`${OPENF1}/${path}`);
  if (!response.ok) throw new Error(`OpenF1 ${response.status}`);
  return (await response.json()) as T;
}

async function loadTrace(sessionKey: number, driver: OpenF1Driver, lap: number | "fastest"): Promise<Trace> {
  const laps = await openf1<Array<{ lap_number: number; lap_duration: number | null; date_start: string | null; is_pit_out_lap?: boolean }>>(
    `laps?session_key=${sessionKey}&driver_number=${driver.driver_number}`,
  );
  const chosen = pickLap(laps, lap);
  if (!chosen?.date_start || !chosen.lap_duration) throw new Error("lap-not-found");
  const end = new Date(Date.parse(chosen.date_start) + chosen.lap_duration * 1000).toISOString();
  const samples = await openf1<CarSample[]>(
    `car_data?session_key=${sessionKey}&driver_number=${driver.driver_number}&date>=${encodeURIComponent(chosen.date_start)}&date<=${encodeURIComponent(end)}`,
  );
  return { label: driver.name_acronym, lap: chosen.lap_number, lapTime: chosen.lap_duration, points: buildTrace(samples, chosen.date_start) };
}

function lineOption(traces: Trace[], pick: (p: TracePoint) => number, yName: string, step = false) {
  return {
    animation: false,
    grid: { left: 48, right: 16, top: 28, bottom: 28 },
    legend: { top: 0, textStyle: { color: CHART_TEXT.secondary } },
    tooltip: { ...baseTooltip(), trigger: "axis" },
    xAxis: { type: "value", name: "m", axisLabel: { color: CHART_TEXT.muted }, splitLine: { show: false }, axisLine: { lineStyle: { color: CHART_GRID_LINE } } },
    yAxis: { type: "value", name: yName, nameTextStyle: { color: CHART_TEXT.muted }, axisLabel: { color: CHART_TEXT.muted }, splitLine: { lineStyle: { color: CHART_GRID_LINE } }, scale: true },
    series: traces.map((trace, i) => ({
      name: `${trace.label} L${trace.lap}`,
      type: "line",
      step: step ? "end" : false,
      showSymbol: false,
      data: trace.points.map((p) => [Math.round(p.distance), pick(p)]),
      lineStyle: { width: 2, color: SERIES_COLORS[i] },
      itemStyle: { color: SERIES_COLORS[i] },
    })),
  };
}

export function TelemetryTab() {
  const t = useTranslations("Playground");
  const sessions = useDuckQuery(
    `SELECT s.session_key, s.session, r.year, r.round, r.grand_prix FROM openf1_sessions s JOIN races r ON r.race_id = s.race_id
     WHERE s.session IN ('R', 'Q', 'SQ', 'SR') ORDER BY r.year DESC, r.round DESC, s.session`,
  );
  const [sessionKey, setSessionKey] = useState<number | null>(null);
  const activeKey = sessionKey ?? (sessions.data?.rows[0] ? Number(sessions.data.rows[0].session_key) : null);
  const [drivers, setDrivers] = useState<OpenF1Driver[]>([]);
  const [a, setA] = useState<number | null>(null);
  const [b, setB] = useState<number | null>(null);
  const [lapA, setLapA] = useState("");
  const [lapB, setLapB] = useState("");
  const [traces, setTraces] = useState<Trace[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (activeKey === null) return;
    let cancelled = false;
    openf1<OpenF1Driver[]>(`drivers?session_key=${activeKey}`)
      .then((list) => {
        if (cancelled) return;
        setTraces([]);
        const unique = [...new Map(list.map((d) => [d.driver_number, d])).values()].sort((x, y) => x.driver_number - y.driver_number);
        setDrivers(unique);
        setA(unique[0]?.driver_number ?? null);
        setB(unique[1]?.driver_number ?? null);
      })
      .catch(() => !cancelled && setDrivers([]));
    return () => {
      cancelled = true;
    };
  }, [activeKey]);

  const compare = async () => {
    if (activeKey === null) return;
    const chosen = [a, b].map((n) => drivers.find((d) => d.driver_number === n)).filter((d): d is OpenF1Driver => Boolean(d));
    const laps = [lapA, lapB].map((v) => (/^\d+$/.test(v.trim()) ? Number(v) : "fastest" as const));
    setStatus("loading");
    setError(null);
    try {
      setTraces(await Promise.all(chosen.map((d, i) => loadTrace(activeKey, d, laps[i]!))));
      setStatus("idle");
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error && e.message === "lap-not-found" ? t("lapNotFound") : t("telemetryError"));
    }
  };

  const options = useMemo(() => {
    if (traces.length === 0) return null;
    const delta = traces.length === 2 ? deltaSeries(traces[0]!.points, traces[1]!.points) : [];
    return {
      speed: lineOption(traces, (p) => p.speed, "km/h"),
      throttle: lineOption(traces, (p) => p.throttle, "%"),
      brake: lineOption(traces, (p) => p.brake, "%", true),
      gear: lineOption(traces, (p) => p.gear, "gear", true),
      delta: delta.length
        ? {
            animation: false,
            grid: { left: 48, right: 16, top: 28, bottom: 28 },
            tooltip: { ...baseTooltip(), trigger: "axis" },
            xAxis: { type: "value", name: "m", axisLabel: { color: CHART_TEXT.muted }, splitLine: { show: false } },
            yAxis: { type: "value", name: "s", axisLabel: { color: CHART_TEXT.muted }, splitLine: { lineStyle: { color: CHART_GRID_LINE } } },
            series: [{ name: `${traces[1]!.label} − ${traces[0]!.label}`, type: "line", showSymbol: false, data: delta, lineStyle: { width: 2, color: SERIES_COLORS[1] }, areaStyle: { color: "rgba(217,89,38,0.12)" } }],
          }
        : null,
    };
  }, [traces]);

  const driverSelect = (value: number | null, set: (n: number) => void, label: string) => (
    <label className="grid gap-1">
      {label}
      <select className={control} value={value ?? ""} onChange={(e) => set(Number(e.target.value))}>
        {drivers.map((d) => (
          <option key={d.driver_number} value={d.driver_number}>
            #{d.driver_number} {d.name_acronym} · {d.full_name}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="grid gap-4">
      <p className="text-sm text-white/65">{t("telemetryIntro")}</p>
      <div className="flex flex-wrap items-end gap-3 text-xs text-white/70">
        <label className="grid gap-1">
          {t("session")}
          <select className={control} value={activeKey ?? ""} onChange={(e) => setSessionKey(Number(e.target.value))}>
            {(sessions.data?.rows ?? []).map((s) => (
              <option key={String(s.session_key)} value={String(s.session_key)}>
                {String(s.year)} R{String(s.round)} {String(s.grand_prix)} · {String(s.session)}
              </option>
            ))}
          </select>
        </label>
        {driverSelect(a, setA, t("driverA"))}
        <label className="grid gap-1">
          {t("lapA")}
          <input className={`${control} w-20`} dir="ltr" placeholder={t("fastest")} value={lapA} onChange={(e) => setLapA(e.target.value)} />
        </label>
        {driverSelect(b, setB, t("driverB"))}
        <label className="grid gap-1">
          {t("lapB")}
          <input className={`${control} w-20`} dir="ltr" placeholder={t("fastest")} value={lapB} onChange={(e) => setLapB(e.target.value)} />
        </label>
        <button type="button" className={buttonClass} onClick={() => void compare()} disabled={status === "loading" || drivers.length === 0}>
          {status === "loading" ? t("loading") : t("compareLaps")}
        </button>
      </div>
      {error ? <p role="alert" className="text-sm text-red-300">{error}</p> : null}
      {traces.length ? (
        <p dir="ltr" className="text-xs text-white/65">
          {traces.map((tr) => `${tr.label} L${tr.lap}: ${tr.lapTime.toFixed(3)} s`).join("  ·  ")}
        </p>
      ) : null}
      {options ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {(["speed", "delta", "throttle", "brake", "gear"] as const).map((key) =>
            options[key] ? (
              <section key={key} className="rounded-2xl border border-white/10 bg-black/20 p-3">
                <h3 className="mb-1 text-sm font-black text-white">{t(`trace.${key}`)}</h3>
                <EChart option={options[key]!} height={240} ariaLabel={t("traceLabel", { name: t(`trace.${key}`) })} />
              </section>
            ) : null,
          )}
        </div>
      ) : null}
      <p className="text-[11px] text-white/45">{t("telemetrySource")}</p>
    </div>
  );
}
