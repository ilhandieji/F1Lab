import type { Metadata } from "next";
import { Suspense } from "react";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { ArchivePageShell } from "@/components/archive/archive-page-shell";
import { SimpleNavbar } from "@/components/archive/simple-navbar";
import { ArchiveHeaderSkeleton } from "@/components/chrome/archive-header-skeleton";
import { ManufacturerView } from "@/components/manufacturer/manufacturer-view";
import { routing } from "@/i18n/routing";
import { getManufacturerProfile } from "@/lib/manufacturer/manufacturer";

type PagePropsengine = PageProps<"/[locale]/engine/[id]">;

const ID = /^[a-z0-9-]{1,100}$/;

async function load(id: string) {
  return ID.test(id) ? getManufacturerProfile("engine", id) : null;
}

export async function generateMetadata({ params }: PagePropsengine): Promise<Metadata> {
  const { locale, id } = await params;
  const resolved = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  const t = await getTranslations({ locale: resolved, namespace: "Metadata" });
  const profile = await load(id);
  if (!profile) return { title: t("manufacturerNotFound") };
  return { title: t("engineTitle", { name: profile.name }), description: t("engineDescription", { name: profile.name }) };
}

export default function Page(props: PagePropsengine) {
  return (
    <Suspense fallback={<ArchiveHeaderSkeleton />}>
      <Content {...props} />
    </Suspense>
  );
}

async function Content({ params }: PagePropsengine) {
  const { id } = await params;
  const profile = await load(id);
  if (!profile) notFound();
  return (
    <ArchivePageShell header={<SimpleNavbar crumbs={[{ label: profile.name }]} />}>
      <ManufacturerView profile={profile} />
    </ArchivePageShell>
  );
}
