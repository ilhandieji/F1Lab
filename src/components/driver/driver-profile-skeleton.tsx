import { useTranslations } from "next-intl";
import { HeadingSkeleton, HeroSkeleton, StatStripSkeleton } from "@/components/archive/page-skeleton";
import { ArchiveHeaderSkeleton } from "@/components/chrome/archive-header-skeleton";
import { archiveMainClass } from "@/lib/layout";
import { DriverSeasonSkeleton } from "./driver-season-skeleton";

export function DriverProfileSkeleton() {
  const t = useTranslations("Common");
  return (
    <div className="relative min-h-screen bg-ink-1 text-fg-1" aria-busy="true" aria-label={t("loadingDriver")}>
      <ArchiveHeaderSkeleton />
      <HeroSkeleton />
      <main className={`${archiveMainClass} pt-10`}>
        <HeadingSkeleton />
        <StatStripSkeleton />
        <div className="mt-16">
          <DriverSeasonSkeleton />
        </div>
      </main>
    </div>
  );
}
