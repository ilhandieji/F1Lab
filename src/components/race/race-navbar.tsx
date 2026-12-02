"use client";

import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { ArchiveBreadcrumb } from "@/components/chrome/archive-breadcrumb";
import { ArchiveHeader } from "@/components/chrome/archive-header";
import { focusRing } from "@/components/chrome/focus";
import { UnderlineTabs } from "@/components/chrome/underline-tabs";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { seasonHref } from "@/lib/grid/seasons";
import { raceHref } from "@/lib/race/routes";
import { isRaceTabId, type RaceNeighbour, type RaceTabId } from "@/lib/race/types";

const TAB_LABEL_KEYS = {
  results: "tabResults",
  sprint: "tabSprint",
  qualifying: "tabQualifying",
  grid: "tabGrid",
  practice: "tabPractice",
  pitstops: "tabPitstops",
  fastest: "tabFastest",
  laps: "tabLaps",
  strategy: "tabStrategy",
  standings: "tabStandings",
} as const satisfies Record<RaceTabId, string>;

type RaceNavbarProps = {
  year: number;
  round: number;
  grandPrixName: string;
  tabs: RaceTabId[];
  previous: RaceNeighbour | null;
  next: RaceNeighbour | null;
};

const arrowClass = `grid h-8 w-8 place-items-center rounded-full border border-line-strong text-sm text-fg-1 transition-colors hover:border-signal/60 hover:text-fg-1 ${focusRing}`;

export function RaceNavbar({ year, round, grandPrixName, tabs, previous, next }: RaceNavbarProps) {
  const t = useTranslations("Race");
  const common = useTranslations("Common");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const activeTab: RaceTabId = isRaceTabId(tabParam) && tabs.includes(tabParam) ? tabParam : "results";

  const onSelectTab = (tab: RaceTabId) => {
    const params = new URLSearchParams(searchParams.toString());
    if (tab === "results") params.delete("tab");
    else params.set("tab", tab);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  return (
    <ArchiveHeader
      breadcrumb={
        <ArchiveBreadcrumb
          items={[
            { href: seasonHref(year), label: String(year) },
            { label: `R${round}`, title: grandPrixName },
          ]}
        />
      }
      tabs={
        <UnderlineTabs
          tabs={tabs.map((id) => ({ id, label: t(TAB_LABEL_KEYS[id]) }))}
          activeId={activeTab}
          onSelect={onSelectTab}
          idPrefix="race"
          label={t("views")}
        />
      }
      yearControl={
        <nav aria-label={t("raceNavigation")} className="flex items-center gap-1.5">
          {previous ? (
            <Link
              href={raceHref(previous.year, previous.round)}
              className={arrowClass}
              aria-label={t("previousRace", { name: previous.grandPrixName, year: previous.year })}
              title={`${previous.grandPrixName} ${previous.year}`}
            >
              <span aria-hidden="true" className="rtl:rotate-180">‹</span>
            </Link>
          ) : (
            <span className={`${arrowClass} opacity-30`} aria-label={common("noEarlierSeason")} />
          )}
          {next ? (
            <Link
              href={raceHref(next.year, next.round)}
              className={arrowClass}
              aria-label={t("nextRace", { name: next.grandPrixName, year: next.year })}
              title={`${next.grandPrixName} ${next.year}`}
            >
              <span aria-hidden="true" className="rtl:rotate-180">›</span>
            </Link>
          ) : (
            <span className={`${arrowClass} opacity-30`} aria-label={common("noLaterSeason")} />
          )}
        </nav>
      }
    />
  );
}
