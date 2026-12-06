import { PageTopAnchor } from "@/components/layout/page-top-anchor";
import { CareerSeasonSkeleton } from "@/components/career/career-skeletons";

export default function ConstructorLoading() {
  return (
    <>
      <PageTopAnchor />
      <CareerSeasonSkeleton rows={4} />
    </>
  );
}
