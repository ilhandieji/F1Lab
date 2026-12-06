"use client";

import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { usePathname, useRouter } from "@/i18n/navigation";
import { ArchiveBreadcrumb } from "@/components/layout/archive-breadcrumb";
import { ArchiveHeader } from "@/components/layout/archive-header";
import { CareerYearNavigation } from "./career-year-navigation";
import { UnderlineTabs } from "@/components/ui/underline-tabs";
import { seasonHref } from "@/lib/grid/seasons";
import { CAREER_TABS, DEFAULT_CAREER_TAB, parseCareerTab, type CareerEntity, type CareerTabId } from "@/lib/routes/career";
import { useCareerNavigation } from "./use-year-navigation";

/** Per-entity wording: the i18n namespace of the tab list and the label of the year list. */
const ENTITY_TEXT = {
  driver: { namespace: "Driver", yearListKey: "careerSeasons" },
  constructor: { namespace: "Constructor", yearListKey: "activeSeasons" },
} as const;

type CareerNavbarProps = {
  entity: CareerEntity;
  id: string;
  careerYears: number[];
  season: number;
  /** Short name in the breadcrumb (driver code or team name) and its full-name tooltip. */
  shortName: string;
  fullName: string;
};

export function CareerNavbar({ entity, id, careerYears, season, shortName, fullName }: CareerNavbarProps) {
  const t = useTranslations("Common");
  const entityText = useTranslations(ENTITY_TEXT[entity].namespace);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeTab = parseCareerTab(searchParams.get("tab"));
  const { previous, next, hrefFor, navigate } = useCareerNavigation(entity, id, careerYears, season);

  const onSelectTab = (tab: CareerTabId) => {
    const params = new URLSearchParams(searchParams.toString());
    if (tab === DEFAULT_CAREER_TAB) params.delete("tab");
    else params.set("tab", tab);
    if (!params.has("season")) params.set("season", String(season));
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  return (
    <ArchiveHeader
      breadcrumb={
        <ArchiveBreadcrumb
          items={[
            { href: seasonHref(season), label: t("grid") },
            { label: shortName, title: fullName },
          ]}
        />
      }
      tabs={
        <UnderlineTabs
          tabs={CAREER_TABS.map((tab) => ({ id: tab.id, label: tab.id === "season" ? t("season") : t("results") }))}
          activeId={activeTab}
          onSelect={onSelectTab}
          idPrefix={entity}
          label={entityText("views")}
        />
      }
      yearControl={
        <CareerYearNavigation
          season={season}
          careerYears={careerYears}
          previous={previous}
          next={next}
          hrefFor={hrefFor}
          navigate={navigate}
          listLabel={t(ENTITY_TEXT[entity].yearListKey)}
        />
      }
    />
  );
}
