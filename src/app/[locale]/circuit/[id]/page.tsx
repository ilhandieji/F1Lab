import type { Metadata } from "next";
import { Suspense } from "react";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { ArchivePageShell } from "@/components/archive/archive-page-shell";
import { SimpleNavbar } from "@/components/archive/simple-navbar";
import { ArchiveHeaderSkeleton } from "@/components/chrome/archive-header-skeleton";
import { CircuitDetail } from "@/components/circuit/circuit-detail";
import { TrackMap } from "@/components/circuit/track-map";
import { PageHero } from "@/components/cinema/page-hero";
import { decadeStill } from "@/lib/cinema/stills";
import { getPrimaryImage } from "@/lib/media/media";
import { WikiSummary } from "@/components/wiki/wiki-summary";
import { routing } from "@/i18n/routing";
import { getCircuitProfile } from "@/lib/circuit/circuit-profile";
import { CIRCUITS_HREF } from "@/lib/circuit/routes";

type CircuitPageProps = PageProps<"/[locale]/circuit/[id]">;

const CIRCUIT_ID = /^[a-z0-9-]{1,100}$/;

async function loadCircuit(id: string) {
  return CIRCUIT_ID.test(id) ? getCircuitProfile(id) : null;
}

export async function generateMetadata({ params }: CircuitPageProps): Promise<Metadata> {
  const { locale, id } = await params;
  const resolved = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  const t = await getTranslations({ locale: resolved, namespace: "Metadata" });
  const circuit = await loadCircuit(id);
  if (!circuit) return { title: t("circuitNotFound") };
  return {
    title: t("circuitTitle", { name: circuit.name }),
    description: t("circuitDescription", { name: circuit.name, place: circuit.placeName }),
  };
}

export default function CircuitPage(props: CircuitPageProps) {
  return (
    <Suspense fallback={<ArchiveHeaderSkeleton />}>
      <CircuitPageContent {...props} />
    </Suspense>
  );
}

async function CircuitPageContent({ params }: CircuitPageProps) {
  const { locale, id } = await params;
  const circuit = await loadCircuit(id);
  if (!circuit) notFound();
  const resolved = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  const [nav, photo, stills, ct] = await Promise.all([
    getTranslations({ locale: resolved, namespace: "Nav" }),
    getPrimaryImage("circuit", circuit.id, "photo"),
    getTranslations({ locale: resolved, namespace: "Stills" }),
    getTranslations({ locale: resolved, namespace: "Circuit" }),
  ]);
  const fallback = decadeStill(circuit.lastYear ?? 2026);

  return (
    <ArchivePageShell
      header={
        <SimpleNavbar crumbs={[{ href: CIRCUITS_HREF, label: nav("circuits") }, { label: circuit.name }]} />
      }
      hero={
        <PageHero
          still={photo ? { src: photo.url, credit: photo.credit, pageUrl: photo.pageUrl } : fallback}
          alt={photo ? circuit.fullName : stills(fallback.id)}
          slate={`${circuit.placeName} · ${circuit.latitude.toFixed(3)}, ${circuit.longitude.toFixed(3)}`}
          kicker={`${ct("kicker")} · ${circuit.countryName ?? ""}`}
          title={circuit.name}
          titleLang="en"
          subtitle={<p lang="en">{circuit.fullName}{circuit.previousNames ? ` · ${circuit.previousNames}` : ""}</p>}
        />
      }
    >
      <CircuitDetail
        circuit={circuit}
        map={
          <div className="grid gap-3">
            <TrackMap circuitId={circuit.id} name={circuit.name} />
          </div>
        }
      />
      <WikiSummary kind="circuit" id={circuit.id} />
    </ArchivePageShell>
  );
}
