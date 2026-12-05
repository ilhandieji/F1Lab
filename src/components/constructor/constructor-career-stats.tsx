import { useTranslations } from "next-intl";
import { SectionHeading } from "@/components/archive/section-heading";
import { StatStrip, type StatItem } from "@/components/archive/stat-strip";
import type { ConstructorCareerTotals } from "@/lib/constructor/types";

const STAT_ITEMS = [
  { key: "championshipWins", label: "titles" },
  { key: "raceWins", label: "wins" },
  { key: "oneTwoFinishes", label: "oneTwos" },
  { key: "podiums", label: "podiums" },
  { key: "polePositions", label: "poles" },
  { key: "fastestLaps", label: "fastestLaps" },
  { key: "careerPoints", label: "points" },
  { key: "bestChampionshipPosition", label: "bestFinish" },
] as const satisfies ReadonlyArray<{ key: keyof ConstructorCareerTotals; label: string }>;

export function ConstructorCareerStats({ totals }: { totals: ConstructorCareerTotals }) {
  const t = useTranslations("Common");
  const constructorText = useTranslations("Constructor");
  const items: StatItem[] = STAT_ITEMS.map(({ key, label }) => {
    const text = label === "oneTwos" ? constructorText("oneTwos") : t(label);
    const value = totals[key];
    if (key === "bestChampionshipPosition") {
      return { key, label: text, value: value ? t("position", { position: value }) : null };
    }
    return { key, label: text, value: typeof value === "number" ? value : null, emphasis: key === "championshipWins" && (value ?? 0) > 0 };
  });

  return (
    <section aria-labelledby="constructor-career-title" className="mt-10">
      <SectionHeading index={1} kicker={t("career")} title={t("careerStats")} id="constructor-career-title" />
      <StatStrip items={items} columns={8} size="md" />
    </section>
  );
}
