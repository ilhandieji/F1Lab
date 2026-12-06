import type { Metadata } from "next";
import { Suspense } from "react";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { connection } from "next/server";
import { ArchivePageShell } from "@/components/archive/archive-page-shell";
import { Panel } from "@/components/archive/panel";
import { SimpleNavbar } from "@/components/archive/simple-navbar";
import { ArchiveHeaderSkeleton } from "@/components/chrome/archive-header-skeleton";
import { PageHero } from "@/components/cinema/page-hero";
import { routing } from "@/i18n/routing";
import { allStills, getStill } from "@/lib/cinema/stills";
import { getCreditedImages } from "@/server/queries/media";

type CreditsPageProps = PageProps<"/[locale]/credits">;

const DATA_SOURCES = [
  { id: "f1db", name: "F1DB", url: "https://github.com/f1db/f1db", license: "CC BY 4.0" },
  { id: "jolpica", name: "Jolpica F1", url: "https://github.com/jolpica/jolpica-f1", license: "CC BY-NC-SA 4.0" },
  { id: "openf1", name: "OpenF1", url: "https://openf1.org", license: "non-commercial use" },
  { id: "openmeteo", name: "Open-Meteo (ERA5)", url: "https://open-meteo.com", license: "CC BY 4.0" },
  { id: "circuits", name: "bacinger/f1-circuits", url: "https://github.com/bacinger/f1-circuits", license: "MIT" },
  { id: "wikipedia", name: "Wikipedia", url: "https://www.wikipedia.org", license: "CC BY-SA 4.0" },
  { id: "wikidata", name: "Wikidata", url: "https://www.wikidata.org", license: "CC0" },
  { id: "commons", name: "Wikimedia Commons", url: "https://commons.wikimedia.org", license: "per file (CC0 / PD / CC BY / CC BY-SA)" },
] as const;

export async function generateMetadata({ params }: CreditsPageProps): Promise<Metadata> {
  const { locale } = await params;
  const resolved = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  const t = await getTranslations({ locale: resolved, namespace: "Credits" });
  return { title: t("title"), description: t("intro") };
}

export default function CreditsPage(props: CreditsPageProps) {
  return (
    <Suspense fallback={<ArchiveHeaderSkeleton />}>
      <CreditsContent {...props} />
    </Suspense>
  );
}

async function CreditsContent({ params }: CreditsPageProps) {
  await connection();
  const { locale } = await params;
  const resolved = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  const [t, nav, images, stills] = await Promise.all([
    getTranslations({ locale: resolved, namespace: "Credits" }),
    getTranslations({ locale: resolved, namespace: "Nav" }),
    getCreditedImages(),
    getTranslations({ locale: resolved, namespace: "Stills" }),
  ]);
  const cinema = allStills();
  const byKind = Map.groupBy(images, (image) => image.entityKind);

  return (
    <ArchivePageShell
      header={<SimpleNavbar crumbs={[{ label: nav("credits") }]} />}
      hero={
        <PageHero
          still={getStill("era-1950")}
          alt={stills("era-1950")}
          slate="Zandvoort · 1950s"
          title={t("title")}
          subtitle={t("intro")}
        />
      }
    >

      <div className="mt-6">
        <Panel title={t("data")}>
          <ul className="grid gap-2 text-sm sm:grid-cols-2">
            {DATA_SOURCES.map((source) => (
              <li key={source.id} className="rounded-xl border border-line bg-ink-0/50 px-3 py-2">
                <a href={source.url} target="_blank" rel="noopener noreferrer" lang="en" className="font-medium text-fg-1 hover:text-signal-ink">
                  {source.name}
                </a>
                <span lang="en" className="ms-2 text-xs text-fg-3">{source.license}</span>
                <p className="mt-0.5 text-xs text-fg-2">{t(`sources.${source.id}`)}</p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="mt-6">
        <Panel title={t("stillsTitle", { count: cinema.length })}>
          <ul className="grid gap-1 text-xs text-fg-2" dir="ltr" lang="en">
            {cinema.map((still) => (
              <li key={still.id}>
                <a href={still.pageUrl} target="_blank" rel="noopener noreferrer" className="underline decoration-line-strong underline-offset-2 hover:text-fg-1">
                  {still.credit}
                </a>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="mt-6">
        <Panel title={t("images", { count: images.length })}>
          <p className="mb-3 text-xs text-fg-3">{t("imagesNote")}</p>
          {[...byKind].map(([kind, list]) => (
            <details key={kind} className="mb-2 rounded-xl border border-line bg-ink-0/50 px-3 py-2">
              <summary className="cursor-pointer text-sm font-medium text-fg-1">
                {t(`kind.${kind}` as "kind.driver")} ({list.length})
              </summary>
              <ul className="mt-2 grid gap-1 text-xs text-fg-2" dir="ltr" lang="en">
                {list.map((image) => (
                  <li key={`${image.entityId}-${image.fileTitle}`}>
                    <span className="text-fg-3">{image.entityId} · </span>
                    <a href={image.pageUrl} target="_blank" rel="noopener noreferrer" className="underline decoration-line-strong underline-offset-2 hover:text-fg-1">
                      {image.credit}
                    </a>
                    {image.licenseUrl ? (
                      <>
                        {" · "}
                        <a href={image.licenseUrl} target="_blank" rel="noopener noreferrer license" className="hover:text-fg-1">
                          {image.license}
                        </a>
                      </>
                    ) : null}
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </Panel>
      </div>
    </ArchivePageShell>
  );
}
