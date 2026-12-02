import { useTranslations } from "next-intl";
import { formatGroupedNumber } from "@/lib/format-number";
import type { ConstructorCareerTotals } from "@/lib/constructor/types";

const STAT_ITEMS: {
  key: keyof ConstructorCareerTotals;
  label: "wins" | "oneTwos" | "podiums" | "poles" | "fastestLaps" | "points" | "titles" | "bestFinish";
  format?: "grouped" | "position";
}[] = [
  { key: "raceWins", label: "wins" },
  { key: "oneTwoFinishes", label: "oneTwos" },
  { key: "podiums", label: "podiums" },
  { key: "polePositions", label: "poles" },
  { key: "fastestLaps", label: "fastestLaps" },
  { key: "careerPoints", label: "points", format: "grouped" },
  { key: "championshipWins", label: "titles" },
  { key: "bestChampionshipPosition", label: "bestFinish", format: "position" },
];

type ConstructorCareerStatsProps = {
  totals: ConstructorCareerTotals;
};

export function ConstructorCareerStats({ totals }: ConstructorCareerStatsProps) {
  const t = useTranslations("Common");
  const constructorText = useTranslations("Constructor");

  return (
    <section
      className="mt-8 rounded-2xl border border-line bg-ink-2 p-4 md:p-5"
      aria-label={t("careerStats")}
    >
      <div className="mb-4 border-b border-line pb-3">
        <h2 className="t-title text-xl text-fg-1">{t("career")}</h2>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STAT_ITEMS.map(({ key, label, format }) => {
          const raw = totals[key];
          const value = typeof raw === "number" ? raw : null;
          const display =
            value === null || (key === "bestChampionshipPosition" && value === 0)
              ? "—"
              : format === "grouped"
                ? formatGroupedNumber(value, 0)
                : format === "position"
                  ? t("position", { position: value })
                  : String(value);
          const labelText = label === "oneTwos" ? constructorText("oneTwos") : t(label);
          return (
            <div
              key={key}
              className="rounded-2xl border border-line bg-[linear-gradient(160deg,rgba(28,28,31,0.9),rgba(16,16,18,0.95))] p-4"
            >
              <p className="text-xs font-medium text-fg-2">{labelText}</p>
              <p dir="ltr" className="t-title mt-2 text-2xl tabular-nums text-fg-1">{display}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
