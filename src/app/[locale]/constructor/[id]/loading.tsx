import { PageTopAnchor } from "@/components/chrome/page-top-anchor";
import { ConstructorSeasonSkeleton } from "@/components/constructor/constructor-season-skeleton";

export default function ConstructorLoading() {
  return (
    <>
      <PageTopAnchor />
      <ConstructorSeasonSkeleton />
    </>
  );
}
