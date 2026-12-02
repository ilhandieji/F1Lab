"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
  POINTS_PRESETS,
  constructorStandings,
  driverStandings,
  parsePointsList,
  type PointsSystem,
  type PresetId,
  type ResultRow,
} from "@/lib/playground/points-engine";
import { sqlInt, useDuckQuery } from "./use-duck-query";

const PRESET_IDS = Object.keys(POINTS_PRESETS) as PresetId[];
const control = "rounded-lg border border-white/15 bg-black/40 px-2 py-1 text-xs text-white";

export function WhatIfTab({ years }: { years: number[] }) {
  const t = useTranslations("Playground");
  const [year, setYear] = useState(1988);
  const [preset, setPreset] = useState<PresetId | "custom">("2010");
  const [custom, setCustom] = useState("25, 18, 15, 12, 10, 8, 6, 4, 2, 1");
  const [bestResults, setBestResults] = useState("");
  const [sprints, setSprints] = useState(true);
  const [fastestLap, setFastestLap] = useState(false);

  const results = useDuckQuery(
    `SELECT r.race_id, r.round, r.session, r.driver_id, r.constructor_id, r.position, coalesce(r.fastest_lap, false) AS fastest_lap
     FROM results r WHERE r.year = ${sqlInt(year)}`,
  );
  const actual = useDuckQuery(
    `SELECT s.driver_id, s.position, s.points, d.name FROM driver_standings s JOIN drivers d ON d.id = s.driver_id WHERE s.year = ${sqlInt(year)}`,
  );
  const teams = useDuckQuery(`SELECT id, name FROM constructors`);

  const system: PointsSystem = useMemo(() => {
    const base: PointsSystem = preset === "custom"
      ? { race: parsePointsList(custom), sprint: [8, 7, 6, 5, 4, 3, 2, 1], fastestLap: 0, fastestLapMaxPosition: 10, bestResults: null }
      : { ...POINTS_PRESETS[preset], race: [...POINTS_PRESETS[preset].race], sprint: [...POINTS_PRESETS[preset].sprint] };
    const best = Number.parseInt(bestResults, 10);
    return {
      ...base,
      sprint: sprints ? (base.sprint.length ? base.sprint : [8, 7, 6, 5, 4, 3, 2, 1]) : [],
      fastestLap: fastestLap ? 1 : 0,
      fastestLapMaxPosition: fastestLap ? (base.fastestLapMaxPosition ?? 10) : null,
      bestResults: Number.isFinite(best) && best > 0 ? best : null,
    };
  }, [preset, custom, bestResults, sprints, fastestLap]);

  const rows: ResultRow[] = useMemo(
    () =>
      (results.data?.rows ?? []).map((r) => ({
        raceId: Number(r.race_id),
        round: Number(r.round),
        session: r.session === "sprint" ? "sprint" : "race",
        driverId: String(r.driver_id),
        constructorId: String(r.constructor_id),
        position: r.position === null ? null : Number(r.position),
        fastestLap: Boolean(r.fastest_lap),
      })),
    [results.data],
  );
  const drivers = useMemo(() => driverStandings(rows, system), [rows, system]);
  const constructors = useMemo(() => constructorStandings(rows, system), [rows, system]);
  const actualById = new Map((actual.data?.rows ?? []).map((r) => [String(r.driver_id), r]));
  const teamName = new Map((teams.data?.rows ?? []).map((r) => [String(r.id), String(r.name)]));
  const actualChampion = (actual.data?.rows ?? []).find((r) => Number(r.position) === 1);
  const newChampion = drivers[0];
  const changed = actualChampion && newChampion && String(actualChampion.driver_id) !== newChampion.id;

  return (
    <div className="grid gap-4">
      <p className="text-sm text-white/65">{t("whatIfIntro")}</p>
      <div className="flex flex-wrap items-end gap-3 text-xs text-white/70">
        <label className="grid gap-1">
          {t("season")}
          <select className={control} value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-1">
          {t("pointsSystem")}
          <select className={control} value={preset} onChange={(e) => setPreset(e.target.value as PresetId | "custom")}>
            {PRESET_IDS.map((id) => (
              <option key={id} value={id}>
                {t(`preset.${id}` as "preset.2010")}
              </option>
            ))}
            <option value="custom">{t("preset.custom")}</option>
          </select>
        </label>
        {preset === "custom" ? (
          <label className="grid gap-1">
            {t("customPoints")}
            <input className={`${control} w-64`} dir="ltr" value={custom} onChange={(e) => setCustom(e.target.value)} />
          </label>
        ) : null}
        <label className="grid gap-1">
          {t("bestResults")}
          <input className={`${control} w-20`} dir="ltr" inputMode="numeric" placeholder={t("all")} value={bestResults} onChange={(e) => setBestResults(e.target.value)} />
        </label>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={sprints} onChange={(e) => setSprints(e.target.checked)} />
          {t("countSprints")}
        </label>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={fastestLap} onChange={(e) => setFastestLap(e.target.checked)} />
          {t("fastestLapPoint")}
        </label>
      </div>
      <p dir="ltr" className="text-[11px] text-white/45">
        {t("pointsTable")}: {system.race.join(" · ")}
        {system.sprint.length ? ` | sprint: ${system.sprint.join(" · ")}` : ""}
      </p>

      {results.loading ? <p className="text-sm text-white/60">{t("loading")}</p> : null}
      {results.error ? <p role="alert" className="text-sm text-red-300">{results.error}</p> : null}

      {newChampion ? (
        <p className={`rounded-xl border px-4 py-3 text-sm font-bold ${changed ? "border-amber-300/50 bg-amber-300/10 text-amber-100" : "border-white/10 bg-black/20 text-white/80"}`}>
          {changed
            ? t("championChanged", {
                actual: String(actualChampion?.name ?? ""),
                next: String(actualById.get(newChampion.id)?.name ?? newChampion.id),
                year,
              })
            : t("championSame", { year })}
        </p>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] text-sm" dir="ltr">
            <caption className="mb-2 text-start text-xs font-bold uppercase tracking-[0.14em] text-white/60">{t("driversWhatIf")}</caption>
            <thead>
              <tr className="text-xs text-white/60">
                <th className="pb-2 text-start">{t("newPos")}</th>
                <th className="pb-2 text-start">{t("driver")}</th>
                <th className="pb-2 text-end">{t("newPts")}</th>
                <th className="pb-2 text-end">{t("dropped")}</th>
                <th className="pb-2 text-end">{t("actualPos")}</th>
                <th className="pb-2 text-end">{t("actualPts")}</th>
                <th className="pb-2 text-end">Δ</th>
              </tr>
            </thead>
            <tbody>
              {drivers.slice(0, 30).map((entry) => {
                const real = actualById.get(entry.id);
                const realPos = real ? Number(real.position) || null : null;
                const delta = realPos ? realPos - entry.position : null;
                return (
                  <tr key={entry.id} className="border-t border-white/10">
                    <td className="py-1.5 font-black tabular-nums">{entry.position}</td>
                    <td className="py-1.5">{String(real?.name ?? entry.id)}</td>
                    <td className="py-1.5 text-end font-black tabular-nums">{entry.points}</td>
                    <td className="py-1.5 text-end tabular-nums text-white/45">{entry.dropped || ""}</td>
                    <td className="py-1.5 text-end tabular-nums text-white/65">{realPos ?? "—"}</td>
                    <td className="py-1.5 text-end tabular-nums text-white/65">{real ? Number(real.points) : "—"}</td>
                    <td className={`py-1.5 text-end tabular-nums ${delta && delta > 0 ? "text-emerald-300" : delta && delta < 0 ? "text-red-300" : "text-white/40"}`}>
                      {delta ? (delta > 0 ? `+${delta}` : delta) : "·"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[18rem] text-sm" dir="ltr">
            <caption className="mb-2 text-start text-xs font-bold uppercase tracking-[0.14em] text-white/60">{t("constructorsWhatIf")}</caption>
            <tbody>
              {constructors.slice(0, 15).map((entry) => (
                <tr key={entry.id} className="border-t border-white/10">
                  <td className="py-1.5 font-black tabular-nums">{entry.position}</td>
                  <td className="py-1.5">{teamName.get(entry.id) ?? entry.id}</td>
                  <td className="py-1.5 text-end font-black tabular-nums">{entry.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
