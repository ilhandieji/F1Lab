import { useTranslations } from "next-intl";
import { HeadingSkeleton, HeroSkeleton, RowsSkeleton, StatStripSkeleton } from "@/components/ui/page-skeleton";
import { ArchiveHeaderSkeleton } from "@/components/layout/archive-header-skeleton";
import { archiveMainClass } from "@/components/ui/layout-classes";

/** Placeholder for one career season while it loads. */
export function CareerSeasonSkeleton({ rows }: { rows: number }) {
  const t = useTranslations("Common");
  return (
    <section aria-busy="true" aria-label={t("loadingSeason")}>
      <HeadingSkeleton />
      <StatStripSkeleton count={4} />
      <div className="mt-12">
        <RowsSkeleton rows={rows} />
      </div>
    </section>
  );
}

/** Placeholder for a whole driver or constructor profile. */
export function CareerProfileSkeleton({ label, rows }: { label: "loadingDriver" | "loadingTeam"; rows: number }) {
  const t = useTranslations("Common");
  return (
    <div className="relative min-h-screen bg-ink-1 text-fg-1" aria-busy="true" aria-label={t(label)}>
      <ArchiveHeaderSkeleton />
      <HeroSkeleton />
      <main className={`${archiveMainClass} pt-10`}>
        <HeadingSkeleton />
        <StatStripSkeleton />
        <div className="mt-16">
          <CareerSeasonSkeleton rows={rows} />
        </div>
      </main>
    </div>
  );
}
