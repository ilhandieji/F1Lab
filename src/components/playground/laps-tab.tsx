"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { RaceLapCharts } from "@/components/race/race-lap-charts";
import { neutralisationPeriods } from "@/lib/race/neutralisation";
import type { RaceLapData } from "@/lib/race/race-laps";
import type { RaceDriverRef } from "@/lib/race/types";
import { sqlInt, useDuckQuery } from "./use-duck-query";

const control = "rounded-lg border border-white/15 bg-black/40 px-2 py-1 text-xs text-white";

export function LapsTab() {
  const t = useTranslations("Playground");
  const [raceId, setRaceId] = useState<number | null>(null);
  const races = useDuckQuery(
    `SELECT r.race_id, r.year, r.round, r.grand_prix, r.laps FROM races r
     WHERE r.race_id IN (SELECT DISTINCT race_id FROM laps WHERE session = 'R') ORDER BY r.year DESC, r.round DESC`,
  );
  const selectedId = raceId ?? (races.data?.rows[0] ? Number(races.data.rows[0].race_id) : null);
  const race = races.data?.rows.find((r) => Number(r.race_id) === selectedId);
  const laps = useDuckQuery(
    selectedId === null
      ? null
      : `SELECT l.driver_id, l.lap, l.position, l.time_ms, l.is_pit_out_lap, d.name, d.abbreviation, d.nationality, d.nationality_code,
                res.display_order
         FROM laps l JOIN drivers d ON d.id = l.driver_id
         LEFT JOIN results res ON res.race_id = l.race_id AND res.driver_id = l.driver_id AND res.session = 'race'
         WHERE l.race_id = ${sqlInt(selectedId)} AND l.session = 'R' AND l.lap <= ${sqlInt(Number(race?.laps ?? 999))}`,
  );
  const control_ = useDuckQuery(
    selectedId === null ? null : `SELECT lap, category, flag, message FROM race_control WHERE race_id = ${sqlInt(selectedId)} AND session = 'R' ORDER BY seq`,
  );

  const data: RaceLapData | null = useMemo(() => {
    const rows = laps.data?.rows ?? [];
    if (!rows.length) return null;
    const totalLaps = Math.max(...rows.map((r) => Number(r.lap)));
    const byDriver = Map.groupBy(rows, (r) => String(r.driver_id));
    const series = [...byDriver].map(([id, list]) => {
      const first = list[0]!;
      const driver: RaceDriverRef = {
        id,
        name: String(first.name),
        abbreviation: String(first.abbreviation ?? ""),
        nationalityAlpha2: (first.nationality_code as string) ?? null,
        nationalityName: (first.nationality as string) ?? null,
      };
      const positions = Array<number | null>(totalLaps).fill(null);
      const lapTimesMs = Array<number | null>(totalLaps).fill(null);
      const pitOutLaps: number[] = [];
      for (const r of list) {
        positions[Number(r.lap) - 1] = r.position === null ? null : Number(r.position);
        lapTimesMs[Number(r.lap) - 1] = r.time_ms === null ? null : Number(r.time_ms);
        if (r.is_pit_out_lap) pitOutLaps.push(Number(r.lap));
      }
      return { driver, finishOrder: Number(first.display_order ?? 999), positions, lapTimesMs, pitOutLaps };
    });
    series.sort((a, b) => a.finishOrder - b.finishOrder);
    const messages = (control_.data?.rows ?? []).map((m) => ({
      lap: m.lap === null ? null : Number(m.lap),
      category: (m.category as string) ?? null,
      flag: (m.flag as string) ?? null,
      message: String(m.message ?? ""),
    }));
    return { session: "R", totalLaps, series, neutralisations: neutralisationPeriods(messages, totalLaps), stints: [] };
  }, [laps.data, control_.data]);

  return (
    <div className="grid gap-4">
      <label className="flex flex-wrap items-center gap-2 text-xs text-white/70">
        {t("chooseRace")}
        <select className={control} value={selectedId ?? ""} onChange={(e) => setRaceId(Number(e.target.value))}>
          {(races.data?.rows ?? []).map((r) => (
            <option key={String(r.race_id)} value={String(r.race_id)}>
              {String(r.year)} · R{String(r.round)} · {String(r.grand_prix)}
            </option>
          ))}
        </select>
      </label>
      {laps.loading || races.loading ? <p className="text-sm text-white/60">{t("loading")}</p> : null}
      {data ? <RaceLapCharts key={selectedId ?? 0} data={data} /> : null}
    </div>
  );
}
