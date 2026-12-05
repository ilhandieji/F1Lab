import { useTranslations } from "next-intl";
import { HeadingSkeleton, RowsSkeleton, StatStripSkeleton } from "@/components/archive/page-skeleton";

export function ConstructorSeasonSkeleton() {
  const t = useTranslations("Common");
  return (
    <section aria-busy="true" aria-label={t("loadingSeason")}>
      <HeadingSkeleton />
      <StatStripSkeleton count={4} />
      <div className="mt-12">
        <RowsSkeleton rows={4} />
      </div>
    </section>
  );
}
