import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { ConstructorRaceLog } from "@/components/constructor/constructor-race-log";
import { ConstructorSeasonPanel } from "@/components/constructor/constructor-season-panel";
import { PageTopAnchor } from "@/components/layout/page-top-anchor";
import { WikiSummary } from "@/components/wiki/wiki-summary";
import { routing } from "@/i18n/routing";
import { getConstructorProfile, getConstructorSeasonView } from "@/server/queries/constructor";
import { parseCareerTab, parseSeasonParam, resolveCareerSeason } from "@/lib/routes/career";

type ConstructorPageProps = {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ season?: string | string[]; tab?: string | string[] }>;
};

export async function generateMetadata({ params }: ConstructorPageProps) {
  const { locale, id } = await params;
  const resolved = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  const t = await getTranslations({ locale: resolved, namespace: "Metadata" });
  const profile = await getConstructorProfile(id);
  if (!profile) return { title: t("constructorNotFound") };
  return {
    title: profile.fullName,
    description: t("constructorDescription", { name: profile.fullName }),
  };
}

export default function ConstructorPage({ params, searchParams }: ConstructorPageProps) {
  return <ConstructorPageContent params={params} searchParams={searchParams} />;
}

async function ConstructorPageContent({ params, searchParams }: ConstructorPageProps) {
  const { id } = await params;
  const profile = await getConstructorProfile(id);
  if (!profile) notFound();

  const resolvedSearchParams = await searchParams;
  const season = resolveCareerSeason(profile, parseSeasonParam(resolvedSearchParams.season));
  const activeTab = parseCareerTab(resolvedSearchParams.tab);

  const view = await getConstructorSeasonView(id, season, profile.name);

  return (
    <>
      <PageTopAnchor />
      {activeTab === "races" ? <ConstructorRaceLog view={view} /> : <ConstructorSeasonPanel view={view} />}
      {activeTab === "season" ? <WikiSummary kind="constructor" id={id} /> : null}
    </>
  );
}
