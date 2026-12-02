import type { Metadata } from "next";
import { Suspense } from "react";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { ArchivePageShell } from "@/components/archive/archive-page-shell";
import { SimpleNavbar } from "@/components/archive/simple-navbar";
import { PlaygroundApp } from "@/components/playground/playground-app";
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
  const [t, nav] = await Promise.all([
    getTranslations({ locale: resolved, namespace: "Playground" }),
    getTranslations({ locale: resolved, namespace: "Nav" }),
  ]);
  return (
    <ArchivePageShell header={<SimpleNavbar crumbs={[{ label: nav("playground") }]} />}>
      <section className="mb-6 rounded-3xl border border-white/10 bg-white/3 p-5 md:p-8">
        <span className="text-[10px] font-black uppercase tracking-[0.18em] text-red-400">{t("kicker")}</span>
        <h1 className="mt-1 text-4xl font-black uppercase tracking-[-0.06em] text-white md:text-5xl">{t("title")}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-white/65">{t("intro")}</p>
      </section>
      <Suspense fallback={null}>
        <PlaygroundApp />
      </Suspense>
    </ArchivePageShell>
  );
}
