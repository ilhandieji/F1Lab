import { Suspense, type ReactNode } from "react";
import { notFound } from "next/navigation";
import { DriverProfileLayout } from "@/components/driver/driver-profile-layout";
import { DriverProfileSkeleton } from "@/components/driver/driver-profile-skeleton";
import { getDriverSeasonBackdrops } from "@/lib/cinema/backdrops";
import { getDriverProfile } from "@/lib/driver/driver-profile";

type DriverLayoutProps = {
  children: ReactNode;
  params: Promise<{ id: string }>;
};

export default function DriverLayout({ children, params }: DriverLayoutProps) {
  return (
    <Suspense fallback={<DriverProfileSkeleton />}>
      <DriverLayoutContent params={params}>{children}</DriverLayoutContent>
    </Suspense>
  );
}

async function DriverLayoutContent({ children, params }: DriverLayoutProps) {
  const { id } = await params;
  const [profile, backdrops] = await Promise.all([getDriverProfile(id), getDriverSeasonBackdrops(id)]);
  if (!profile) notFound();

  return (
    <DriverProfileLayout profile={profile} backdrops={backdrops}>
      {children}
    </DriverProfileLayout>
  );
}
