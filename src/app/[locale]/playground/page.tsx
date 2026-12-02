import type { Metadata } from "next";
import { Suspense } from "react";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { ArchivePageShell } from "@/components/archive/archive-page-shell";
import { SimpleNavbar } from "@/components/archive/simple-navbar";
import { PageHero } from "@/components/cinema/page-hero";
import { PlaygroundApp } from "@/components/playground/playground-app";
import { getStill } from "@/lib/cinema/stills";
import { routing } from "@/i18n/routing";

type PlaygroundPageProps = PageProps<"/[locale]/playground">;

export async function generateMetadata({ params }: PlaygroundPageProps): Promise<Metadata> {
  const { locale } = await params;
  const resolved = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  const t = await getTranslations({ locale: resolved, namespace: "Playground" });
  return { title: t("title"), description: t("intro") };
}

/** Everything below the header runs in the browser: DuckDB-WASM over Parquet files, no server queries. */
export default async function PlaygroundPage({ params }: PlaygroundPageProps) {
  const { locale } = await params;
  const resolved = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  const [t, nav, stills] = await Promise.all([
    getTranslations({ locale: resolved, namespace: "Playground" }),
    getTranslations({ locale: resolved, namespace: "Nav" }),
    getTranslations({ locale: resolved, namespace: "Stills" }),
  ]);
  return (
    <ArchivePageShell
      header={<SimpleNavbar crumbs={[{ label: nav("playground") }]} />}
      hero={
        <PageHero
          still={getStill("sparks-2025")}
          alt={stills("sparks-2025")}
          slate="Suzuka · 2025 · DuckDB-WASM"
          kicker={t("kicker")}
          title={t("title")}
          subtitle={t("intro")}
        />
      }
    >
      <Suspense fallback={null}>
        <PlaygroundApp />
      </Suspense>
    </ArchivePageShell>
  );
}
