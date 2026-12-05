"use client";

import { Suspense, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { parseDriverSeasonParam, resolveDriverSeason } from "@/lib/driver/routes";
import type { DriverProfile } from "@/lib/driver/types";
import { isDriverTabId, type DriverTabId } from "@/lib/driver/types";
import type { TeamBackdrop } from "@/lib/cinema/backdrops";
import { DriverProfileShell } from "./driver-profile-shell";

type DriverProfileLayoutProps = {
  profile: DriverProfile;
  backdrops?: Record<number, TeamBackdrop>;
  children: ReactNode;
};

function DriverProfileLayoutConnected({ profile, backdrops, children }: DriverProfileLayoutProps) {
  const searchParams = useSearchParams();
  const season = resolveDriverSeason(
    profile,
    parseDriverSeasonParam(searchParams.get("season") ?? undefined),
  );
  const tabParam = searchParams.get("tab");
  const activeTab: DriverTabId = isDriverTabId(tabParam) ? tabParam : "season";

  return (
    <DriverProfileShell profile={profile} season={season} activeTab={activeTab} backdrops={backdrops}>
      {children}
    </DriverProfileShell>
  );
}

export function DriverProfileLayout({ profile, backdrops, children }: DriverProfileLayoutProps) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ink-1" aria-busy="true" />}>
      <DriverProfileLayoutConnected profile={profile} backdrops={backdrops}>{children}</DriverProfileLayoutConnected>
    </Suspense>
  );
}
