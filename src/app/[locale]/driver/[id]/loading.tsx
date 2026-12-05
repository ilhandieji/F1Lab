import { PageTopAnchor } from "@/components/chrome/page-top-anchor";
import { DriverSeasonSkeleton } from "@/components/driver/driver-season-skeleton";

export default function DriverLoading() {
  return (
    <>
      <PageTopAnchor />
      <DriverSeasonSkeleton />
    </>
  );
}
