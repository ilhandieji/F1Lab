import { useTranslations } from "next-intl";
import { SectionHeading } from "@/components/archive/section-heading";
import { StatStrip, type StatItem } from "@/components/archive/stat-strip";
import type { DriverCareerTotals } from "@/lib/driver/types";

const STAT_ITEMS = [
  { key: "championshipWins", label: "titles" },
  { key: "raceWins", label: "wins" },
  { key: "podiums", label: "podiums" },
  { key: "polePositions", label: "poles" },
  { key: "fastestLaps", label: "fastestLaps" },
  { key: "grandSlams", label: "grandSlams" },
  { key: "careerPoints", label: "points" },
  { key: "bestChampionshipPosition", label: "bestFinish" },
] as const satisfies ReadonlyArray<{ key: keyof DriverCareerTotals; label: string }>;

export function DriverCareerStats({ totals }: { totals: DriverCareerTotals }) {
  const t = useTranslations("Common");
  const items: StatItem[] = STAT_ITEMS.map(({ key, label }) => {
    const value = totals[key];
    if (key === "bestChampionshipPosition") {
      return { key, label: t(label), value: value ? t("position", { position: value }) : null };
    }
    return { key, label: t(label), value: typeof value === "number" ? value : null, emphasis: key === "championshipWins" && (value ?? 0) > 0 };
  });

  return (
    <section aria-labelledby="driver-career-title">
      <SectionHeading index={1} kicker={t("career")} title={t("careerStats")} id="driver-career-title" />
      <StatStrip items={items} columns={8} size="md" />
    </section>
  );
}
