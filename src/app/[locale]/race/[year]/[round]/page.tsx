import type { Metadata } from "next";
import { Suspense } from "react";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { ArchivePageShell } from "@/components/archive/archive-page-shell";
import { ArchiveHeaderSkeleton } from "@/components/chrome/archive-header-skeleton";
import { RaceHero } from "@/components/race/race-hero";
import { RaceNavbar } from "@/components/race/race-navbar";
import { RaceTabContent } from "@/components/race/race-panels";
import { routing } from "@/i18n/routing";
import { parseRaceParams } from "@/lib/race/routes";
import { getRaceWeekend } from "@/lib/race/race-weekend";
import { availableRaceTabs, isRaceTabId } from "@/lib/race/types";

type RacePageProps = PageProps<"/[locale]/race/[year]/[round]">;

export async function generateMetadata({ params }: RacePageProps): Promise<Metadata> {
  const { locale, year, round } = await params;
  const resolved = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  const t = await getTranslations({ locale: resolved, namespace: "Metadata" });
  const parsed = parseRaceParams(year, round);
  const race = parsed ? await getRaceWeekend(parsed.year, parsed.round) : null;
  if (!race) return { title: t("raceNotFound") };
  const values = { name: race.grandPrixName, year: race.year };
  return { title: t("raceTitle", values), description: t("raceDescription", values) };
}

export default function RacePage(props: RacePageProps) {
  return (
    <Suspense fallback={<ArchiveHeaderSkeleton />}>
      <RacePageContent {...props} />
    </Suspense>
  );
}

async function RacePageContent({ params, searchParams }: RacePageProps) {
  const { year, round } = await params;
  const parsed = parseRaceParams(year, round);
  if (!parsed) notFound();
  const race = await getRaceWeekend(parsed.year, parsed.round);
  if (!race) notFound();

  const tabs = availableRaceTabs(race);
  const tabValue = (await searchParams).tab;
  const tabRaw = Array.isArray(tabValue) ? tabValue[0] : tabValue;
  const activeTab = isRaceTabId(tabRaw) && tabs.includes(tabRaw) ? tabRaw : "results";

  return (
    <ArchivePageShell
      mainId="race-main-content"
      header={
        <Suspense fallback={<ArchiveHeaderSkeleton />}>
          <RaceNavbar
            year={race.year}
            round={race.round}
            grandPrixName={race.grandPrixName}
            tabs={tabs}
            previous={race.previous}
            next={race.next}
          />
        </Suspense>
      }
    >
      <RaceHero race={race} />
      <div className="mt-6">
        <RaceTabContent race={race} tab={activeTab} />
      </div>
    </ArchivePageShell>
  );
}
