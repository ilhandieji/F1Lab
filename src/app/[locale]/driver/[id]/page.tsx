import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { DriverRaceLog } from "@/components/driver/driver-race-log";
import { DriverSeasonPanel } from "@/components/driver/driver-season-panel";
import { PageTopAnchor } from "@/components/layout/page-top-anchor";
import { JsonLd } from "@/components/seo/json-ld";
import { WikiSummary } from "@/components/wiki/wiki-summary";
import { routing } from "@/i18n/routing";
import { getDriverProfile, getDriverSeasonView } from "@/server/queries/driver";
import { parseCareerTab, parseSeasonParam, resolveCareerSeason } from "@/lib/routes/career";

type DriverPageProps = {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ season?: string | string[]; tab?: string | string[] }>;
};

export async function generateMetadata({ params }: DriverPageProps) {
  const { locale, id } = await params;
  const resolved = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  const t = await getTranslations({ locale: resolved, namespace: "Metadata" });
  const profile = await getDriverProfile(id);
  if (!profile) return { title: t("driverNotFound") };
  return {
    title: profile.fullName,
    description: t("driverDescription", { name: profile.fullName }),
  };
}

export default function DriverPage({ params, searchParams }: DriverPageProps) {
  return <DriverPageContent params={params} searchParams={searchParams} />;
}

async function DriverPageContent({ params, searchParams }: DriverPageProps) {
  const { id } = await params;
  const profile = await getDriverProfile(id);
  if (!profile) notFound();

  const resolvedSearchParams = await searchParams;
  const season = resolveCareerSeason(profile, parseSeasonParam(resolvedSearchParams.season));
  const activeTab = parseCareerTab(resolvedSearchParams.tab);

  const view = await getDriverSeasonView(id, season);

  return (
    <>
      <PageTopAnchor />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Person",
          name: profile.fullName,
          alternateName: profile.name,
          birthDate: profile.dateOfBirth,
          ...(profile.dateOfDeath ? { deathDate: profile.dateOfDeath } : {}),
          birthPlace: profile.placeOfBirth,
          nationality: profile.nationality,
          jobTitle: "Racing driver",
        }}
      />
      {activeTab === "races" ? <DriverRaceLog view={view} /> : <DriverSeasonPanel view={view} />}
      {activeTab === "season" ? <WikiSummary kind="driver" id={id} /> : null}
    </>
  );
}
