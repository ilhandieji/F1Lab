import { useTranslations } from "next-intl";
import { HeadingSkeleton, HeroSkeleton, StatStripSkeleton } from "@/components/archive/page-skeleton";
import { ArchiveHeaderSkeleton } from "@/components/chrome/archive-header-skeleton";
import { archiveMainClass } from "@/lib/layout";
import { ConstructorSeasonSkeleton } from "./constructor-season-skeleton";

export function ConstructorProfileSkeleton() {
  const t = useTranslations("Common");
  return (
    <div className="relative min-h-screen bg-ink-1 text-fg-1" aria-busy="true" aria-label={t("loadingTeam")}>
      <ArchiveHeaderSkeleton />
      <HeroSkeleton />
      <main className={`${archiveMainClass} pt-10`}>
        <HeadingSkeleton />
        <StatStripSkeleton />
        <div className="mt-16">
          <ConstructorSeasonSkeleton />
        </div>
      </main>
    </div>
  );
}
