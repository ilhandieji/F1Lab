import { PageTopAnchor } from "@/components/layout/page-top-anchor";
import { CareerSeasonSkeleton } from "@/components/career/career-skeletons";

export default function DriverLoading() {
  return (
    <>
      <PageTopAnchor />
      <CareerSeasonSkeleton rows={2} />
    </>
  );
}
