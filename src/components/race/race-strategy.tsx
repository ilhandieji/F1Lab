import { useTranslations } from "next-intl";
import type { RaceLapData } from "@/lib/race/race-laps";

/** Conventional Pirelli compound colours; the compound name is always shown too. */
const COMPOUND_STYLE: Record<string, { bg: string; fg: string }> = {
  SOFT: { bg: "#e66767", fg: "#1a1a19" },
  MEDIUM: { bg: "#c98500", fg: "#1a1a19" },
  HARD: { bg: "#f0efec", fg: "#1a1a19" },
  INTERMEDIATE: { bg: "#0ca30c", fg: "#f0efec" },
  WET: { bg: "#3987e5", fg: "#f0efec" },
};
const UNKNOWN_STYLE = { bg: "rgba(255,255,255,0.25)", fg: "#f0efec" };

export function RaceStrategy({ data }: { data: RaceLapData }) {
  const t = useTranslations("Race");
  const compoundLabel = (compound: string | null) =>
    t(`compound.${compound && compound in COMPOUND_STYLE ? compound : "UNKNOWN"}` as "compound.SOFT");
  const used = [...new Set(data.stints.flatMap((s) => s.bars.map((b) => b.compound ?? "UNKNOWN")))];

  return (
    <div>
      <ul className="mb-4 flex flex-wrap gap-3 text-xs text-white/70">
        {used.map((compound) => {
          const style = COMPOUND_STYLE[compound] ?? UNKNOWN_STYLE;
          return (
            <li key={compound} className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="h-3 w-5 rounded-sm" style={{ background: style.bg }} />
              {compoundLabel(compound)}
            </li>
          );
        })}
      </ul>
      <ol className="grid gap-1.5" dir="ltr">
        {data.stints.map((row) => (
          <li key={row.driver.id} className="grid grid-cols-[3rem_minmax(0,1fr)] items-center gap-2">
            <span className="text-xs font-black text-white/80" title={row.driver.name}>
              {row.driver.abbreviation || row.driver.name}
            </span>
            <div className="relative h-6 rounded bg-white/5">
              {row.bars.map((bar, index) => {
                const style = COMPOUND_STYLE[bar.compound ?? ""] ?? UNKNOWN_STYLE;
                const left = ((bar.fromLap - 1) / data.totalLaps) * 100;
                const width = ((bar.toLap - bar.fromLap + 1) / data.totalLaps) * 100;
                const label = `${compoundLabel(bar.compound)} · L${bar.fromLap}–${bar.toLap}${
                  bar.tyreAge ? ` · ${t("tyreAge", { laps: bar.tyreAge })}` : ""
                }`;
                return (
                  <span
                    key={index}
                    title={label}
                    aria-label={label}
                    className="absolute inset-y-0 flex items-center overflow-hidden rounded-[4px] border-2 border-[#16161a] px-1 text-[10px] font-bold"
                    style={{ left: `${left}%`, width: `${width}%`, background: style.bg, color: style.fg }}
                  >
                    {width > 6 ? `${bar.compound?.[0] ?? "?"} ${bar.toLap - bar.fromLap + 1}` : ""}
                  </span>
                );
              })}
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-white/45">{t("lapSource")}</p>
    </div>
  );
}
