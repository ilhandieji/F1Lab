import type { Metadata } from "next";
import { Suspense } from "react";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { ArchivePageShell } from "@/components/archive/archive-page-shell";
import { ArchiveHeaderSkeleton } from "@/components/chrome/archive-header-skeleton";
import { PageHero } from "@/components/cinema/page-hero";
import { RaceHero, RaceHeroSubtitle } from "@/components/race/race-hero";
import { decadeStill } from "@/lib/cinema/stills";
import { getPrimaryImage } from "@/server/queries/media";
import { RaceNavbar } from "@/components/race/race-navbar";
import { RaceTabContent } from "@/components/race/race-panels";
import { routing } from "@/i18n/routing";
import { parseRaceParams } from "@/lib/race/routes";
import { getRaceLapAvailability, getRaceLapData, getRaceWeather } from "@/server/queries/race";
import { getRaceWeekend } from "@/server/queries/race";
import { RaceWeatherCard } from "@/components/race/race-weather";
import { JsonLd } from "@/components/seo/json-ld";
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

  const [lapAvailability, weather, circuitPhoto, stills] = await Promise.all([
    getRaceLapAvailability(race.id),
    getRaceWeather(race.id),
    getPrimaryImage("circuit", race.circuit.id, "photo"),
    getTranslations("Stills"),
  ]);
  const t = await getTranslations("Race");
  const fallback = decadeStill(race.year);
  const heroStill = circuitPhoto
    ? { src: circuitPhoto.url, credit: circuitPhoto.credit, pageUrl: circuitPhoto.pageUrl }
    : fallback;
  const tabs = availableRaceTabs(race, lapAvailability);
  const tabValue = (await searchParams).tab;
  const tabRaw = Array.isArray(tabValue) ? tabValue[0] : tabValue;
  const activeTab = isRaceTabId(tabRaw) && tabs.includes(tabRaw) ? tabRaw : "results";
  const lapData =
    activeTab === "laps" || activeTab === "strategy"
      ? await getRaceLapData(race.id, race.laps, race.results.map((row) => row.driver))
      : null;

  return (
    <ArchivePageShell
      mainId="race-main-content"
      hero={
        <PageHero
          still={heroStill}
          alt={circuitPhoto ? race.circuit.name : stills(fallback.id)}
          slate={`R${race.round} · ${race.circuit.name} · ${race.date}`}
          kicker={`${t("roundOf", { round: race.round, total: race.roundsInSeason })} · ${race.year}`}
          title={race.grandPrixName}
          titleLang="en"
          subtitle={<RaceHeroSubtitle race={race} />}
        />
      }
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
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "SportsEvent",
          name: `${race.grandPrixName} ${race.year}`,
          alternateName: race.officialName,
          sport: "Formula One",
          startDate: race.time ? `${race.date}T${race.time}:00Z` : race.date,
          location: {
            "@type": "Place",
            name: race.circuit.name,
            address: { "@type": "PostalAddress", addressLocality: race.circuit.placeName, addressCountry: race.circuit.countryAlpha2 ?? undefined },
          },
          ...(race.results[0] && race.results[0].positionNumber === 1
            ? { winner: { "@type": "Person", name: race.results[0].driver.name } }
            : {}),
        }}
      />
      <RaceHero race={race} />
      {weather ? <RaceWeatherCard weather={weather} /> : null}
      <div className="mt-6">
        <RaceTabContent race={race} tab={activeTab} lapData={lapData} />
      </div>
    </ArchivePageShell>
  );
}
