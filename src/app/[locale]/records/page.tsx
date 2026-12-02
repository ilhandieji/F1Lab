import type { Metadata } from "next";
import { Suspense } from "react";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { connection } from "next/server";
import { ArchivePageShell } from "@/components/archive/archive-page-shell";
import { SimpleNavbar } from "@/components/archive/simple-navbar";
import { ArchiveHeaderSkeleton } from "@/components/chrome/archive-header-skeleton";
import { RecordsView } from "@/components/records/records-view";
import { routing } from "@/i18n/routing";
import { getAllTimeRecords } from "@/lib/records/records";

type RecordsPageProps = PageProps<"/[locale]/records">;

export async function generateMetadata({ params }: RecordsPageProps): Promise<Metadata> {
  const { locale } = await params;
  const resolved = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  const t = await getTranslations({ locale: resolved, namespace: "Metadata" });
  return { title: t("recordsTitle"), description: t("recordsDescription") };
}

export default function RecordsPage(props: RecordsPageProps) {
  return (
    <Suspense fallback={<ArchiveHeaderSkeleton />}>
      <RecordsPageContent {...props} />
    </Suspense>
  );
}

async function RecordsPageContent({ params }: RecordsPageProps) {
  // Render per request (data is still cached) so builds without a database, like CI, succeed.
  await connection();
  const { locale } = await params;
  const resolved = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  const nav = await getTranslations({ locale: resolved, namespace: "Nav" });
  const records = await getAllTimeRecords();
  return (
    <ArchivePageShell header={<SimpleNavbar crumbs={[{ label: nav("records") }]} />}>
      <RecordsView records={records} />
    </ArchivePageShell>
  );
}
