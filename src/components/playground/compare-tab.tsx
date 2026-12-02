"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { CHART_GRID_LINE, CHART_TEXT, EChart, SERIES_COLORS, baseTooltip } from "@/components/charts/echart";
import { focusRing } from "@/components/chrome/focus";
import { sqlString, useDuckQuery } from "./use-duck-query";

const MAX_DRIVERS = 4;
const DEFAULT_DRIVERS = ["lewis-hamilton", "max-verstappen"];

type StatKey = "titles" | "wins" | "podiums" | "poles" | "fastest_laps" | "starts" | "points" | "grand_slams";
const STATS: StatKey[] = ["titles", "wins", "podiums", "poles", "fastest_laps", "grand_slams", "starts", "points"];

export function CompareTab() {
  const t = useTranslations("Playground");
  const [selected, setSelected] = useState<string[]>(DEFAULT_DRIVERS);
  const [search, setSearch] = useState("");
  const term = search.trim();

  const matches = useDuckQuery(
    term.length >= 2
      ? `SELECT id, name, nationality FROM drivers WHERE name ILIKE ${sqlString(`%${term}%`)} ORDER BY starts DESC LIMIT 8`
      : null,
  );
  const ids = selected.map(sqlString).join(",");
  const stats = useDuckQuery(selected.length ? `SELECT * FROM drivers WHERE id IN (${ids})` : null);
  const bySeason = useDuckQuery(
    selected.length
      ? `SELECT driver_id, year, count(*) FILTER (WHERE position = 1) AS wins, sum(points) AS points
         FROM results WHERE session = 'race' AND driver_id IN (${ids}) GROUP BY ALL ORDER BY year`
      : null,
  );
  const h2h = useDuckQuery(
    selected.length === 2
      ? `WITH a AS (SELECT race_id, constructor_id, position FROM results WHERE session = 'race' AND driver_id = ${sqlString(selected[0]!)}),
              b AS (SELECT race_id, constructor_id, position FROM results WHERE session = 'race' AND driver_id = ${sqlString(selected[1]!)}),
              qa AS (SELECT race_id, position FROM qualifying WHERE driver_id = ${sqlString(selected[0]!)}),
              qb AS (SELECT race_id, position FROM qualifying WHERE driver_id = ${sqlString(selected[1]!)})
         SELECT count(*) AS races,
                count(*) FILTER (WHERE coalesce(a.position, 999) < coalesce(b.position, 999)) AS race_a,
                count(*) FILTER (WHERE coalesce(b.position, 999) < coalesce(a.position, 999)) AS race_b,
                count(*) FILTER (WHERE qa.position < qb.position) AS quali_a,
                count(*) FILTER (WHERE qb.position < qa.position) AS quali_b
         FROM a JOIN b ON a.race_id = b.race_id AND a.constructor_id = b.constructor_id
         LEFT JOIN qa ON qa.race_id = a.race_id LEFT JOIN qb ON qb.race_id = a.race_id`
      : null,
  );

  const rows = useMemo(() => {
    const byId = new Map((stats.data?.rows ?? []).map((r) => [String(r.id), r]));
    return selected.map((id) => byId.get(id)).filter((r): r is Record<string, unknown> => Boolean(r));
  }, [stats.data, selected]);
  const colorOf = (id: string) => SERIES_COLORS[selected.indexOf(id)] ?? SERIES_COLORS[0];

  const option = useMemo(() => {
    const data = bySeason.data?.rows ?? [];
    const years = [...new Set(data.map((r) => Number(r.year)))].sort((a, b) => a - b);
    return {
      animation: false,
      grid: { left: 40, right: 16, top: 36, bottom: 32 },
      legend: { top: 0, textStyle: { color: CHART_TEXT.secondary } },
      tooltip: { ...baseTooltip(), trigger: "axis" },
      xAxis: { type: "category", data: years.map(String), axisLabel: { color: CHART_TEXT.muted }, axisLine: { lineStyle: { color: CHART_GRID_LINE } } },
      yAxis: { type: "value", minInterval: 1, axisLabel: { color: CHART_TEXT.muted }, splitLine: { lineStyle: { color: CHART_GRID_LINE } } },
      series: rows.map((driver) => {
        const id = String(driver.id);
        const wins = new Map(data.filter((r) => r.driver_id === id).map((r) => [Number(r.year), Number(r.wins)]));
        return {
          name: String(driver.name),
          type: "bar",
          data: years.map((y) => wins.get(y) ?? null),
          itemStyle: { color: colorOf(id), borderRadius: [4, 4, 0, 0] },
          barMaxWidth: 18,
        };
      }),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bySeason.data, rows]);

  const h = h2h.data?.rows[0];
  const names = rows.map((r) => String(r.name));

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-2">
        {rows.map((driver) => (
          <button
            key={String(driver.id)}
            type="button"
            onClick={() => setSelected((cur) => cur.filter((id) => id !== driver.id))}
            className={`inline-flex items-center gap-2 rounded-full border border-white/20 px-3 py-1 text-xs font-bold text-white ${focusRing}`}
            aria-label={t("removeDriver", { name: String(driver.name) })}
          >
            <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: colorOf(String(driver.id)) }} />
            {String(driver.name)} <span aria-hidden="true">×</span>
          </button>
        ))}
        {selected.length < MAX_DRIVERS ? (
          <div className="relative">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("addDriver")}
              aria-label={t("addDriver")}
              className="w-56 rounded-lg border border-white/15 bg-black/40 px-3 py-1.5 text-xs text-white"
            />
            {term.length >= 2 && matches.data?.rows.length ? (
              <ul className="absolute z-20 mt-1 w-72 rounded-xl border border-white/10 bg-[#0c0d12] p-1 shadow-xl">
                {matches.data.rows.map((m) => (
                  <li key={String(m.id)}>
                    <button
                      type="button"
                      className={`w-full rounded-lg px-3 py-1.5 text-start text-xs text-white hover:bg-white/10 ${focusRing}`}
                      onClick={() => {
                        setSelected((cur) => (cur.includes(String(m.id)) ? cur : [...cur, String(m.id)]));
                        setSearch("");
                      }}
                    >
                      {String(m.name)} <span className="text-white/45">{String(m.nationality)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>

      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] text-sm" dir="ltr">
            <thead>
              <tr className="text-xs text-white/60">
                <th className="pb-2 text-start" />
                {rows.map((d) => (
                  <th key={String(d.id)} className="pb-2 text-end font-bold text-white">{String(d.name)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {STATS.map((key) => {
                const values = rows.map((d) => Number(d[key] ?? 0));
                const best = Math.max(...values);
                return (
                  <tr key={key} className="border-t border-white/10">
                    <th scope="row" className="py-1.5 text-start text-xs font-bold text-white/65">{t(`stat.${key}`)}</th>
                    {values.map((v, i) => (
                      <td key={i} className={`py-1.5 text-end tabular-nums ${v === best && v > 0 ? "font-black text-white" : "text-white/70"}`}>
                        {Number.isInteger(v) ? v : v.toFixed(1)}
                      </td>
                    ))}
                  </tr>
                );
              })}
              <tr className="border-t border-white/10">
                <th scope="row" className="py-1.5 text-start text-xs font-bold text-white/65">{t("stat.winRate")}</th>
                {rows.map((d) => (
                  <td key={String(d.id)} className="py-1.5 text-end tabular-nums text-white/70">
                    {Number(d.starts) ? `${((100 * Number(d.wins)) / Number(d.starts)).toFixed(1)}%` : "—"}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      ) : null}

      {h && Number(h.races) > 0 ? (
        <section className="rounded-2xl border border-white/10 bg-black/20 p-4 text-sm">
          <h3 className="mb-2 font-black text-white">{t("teammateH2H", { races: Number(h.races) })}</h3>
          <p className="text-white/75" dir="ltr">
            {t("h2hRace")}: {names[0]} {Number(h.race_a)} – {Number(h.race_b)} {names[1]} · {t("h2hQuali")}: {names[0]} {Number(h.quali_a)} –{" "}
            {Number(h.quali_b)} {names[1]}
          </p>
        </section>
      ) : selected.length === 2 && h2h.data ? (
        <p className="text-xs text-white/50">{t("neverTeammates")}</p>
      ) : null}

      {rows.length ? (
        <section className="rounded-2xl border border-white/10 bg-black/20 p-3">
          <h3 className="mb-2 text-sm font-black text-white">{t("winsPerSeason")}</h3>
          <EChart option={option} height={320} ariaLabel={t("winsPerSeasonLabel")} />
        </section>
      ) : null}
    </div>
  );
}
