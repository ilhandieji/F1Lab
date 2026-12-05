import type { Metadata } from "next";
import { Suspense } from "react";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { ArchivePageShell } from "@/components/archive/archive-page-shell";
import { SimpleNavbar } from "@/components/archive/simple-navbar";
import { ArchiveHeaderSkeleton } from "@/components/chrome/archive-header-skeleton";
import { CircuitList } from "@/components/circuit/circuit-list";
import { PageHero } from "@/components/cinema/page-hero";
import { getStill } from "@/lib/cinema/stills";
import { routing } from "@/i18n/routing";
import { getCircuitList } from "@/lib/circuit/circuit-profile";

type CircuitsPageProps = PageProps<"/[locale]/circuit">;

const TYPES = new Set(["RACE", "STREET", "ROAD"]);

export async function generateMetadata({ params }: CircuitsPageProps): Promise<Metadata> {
  const { locale } = await params;
  const resolved = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  const t = await getTranslations({ locale: resolved, namespace: "Metadata" });
  return { title: t("circuitsTitle"), description: t("circuitsDescription") };
}

export default function CircuitsPage(props: CircuitsPageProps) {
  return (
    <Suspense fallback={<ArchiveHeaderSkeleton />}>
      <CircuitsPageContent {...props} />
    </Suspense>
  );
}

async function CircuitsPageContent({ params, searchParams }: CircuitsPageProps) {
  const { locale } = await params;
  const resolved = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  const [nav, ct, stills] = await Promise.all([
    getTranslations({ locale: resolved, namespace: "Nav" }),
    getTranslations({ locale: resolved, namespace: "Circuit" }),
    getTranslations({ locale: resolved, namespace: "Stills" }),
  ]);
  const typeValue = (await searchParams).type;
  const typeRaw = Array.isArray(typeValue) ? typeValue[0] : typeValue;
  const type = typeRaw && TYPES.has(typeRaw) ? typeRaw : null;
  const all = await getCircuitList();
  const circuits = type ? all.filter((circuit) => circuit.type === type) : all;

  return (
    <ArchivePageShell
      header={<SimpleNavbar crumbs={[{ label: nav("circuits") }]} />}
      hero={
        <PageHero
          still={getStill("night-singapore")}
          alt={stills("night-singapore")}
          slate="Marina Bay · Singapore"
          kicker={ct("listKicker")}
          title={ct("listTitle")}
          subtitle={ct("listIntro", { count: all.length })}
          size="tall"
        />
      }
    >
      <CircuitList circuits={circuits} type={type} total={all.length} />
    </ArchivePageShell>
  );
}
