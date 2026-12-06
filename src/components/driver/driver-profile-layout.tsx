"use client";

import { Suspense, type ReactNode } from "react";
import { CareerNavbar } from "@/components/career/career-navbar";
import { CareerProfileShell } from "@/components/career/career-profile-shell";
import { useCareerSearchState } from "@/components/career/use-year-navigation";
import { DriverProfileFocusBar } from "@/components/career/profile-focus-bar";
import type { DriverProfile } from "@/lib/driver/types";
import type { TeamBackdrop } from "@/lib/media/types";
import { DriverCareerStats } from "./driver-career-stats";
import { DriverFamily } from "./driver-family";
import { DriverHero } from "./driver-hero";

type DriverProfileLayoutProps = {
  profile: DriverProfile;
  backdrops?: Record<number, TeamBackdrop>;
  children: ReactNode;
};

function DriverProfileFrame({ profile, backdrops, children }: DriverProfileLayoutProps) {
  const { season, activeTab } = useCareerSearchState(profile);
  return (
    <CareerProfileShell
      entity="driver"
      id={profile.id}
      careerYears={profile.careerYears}
      season={season}
      activeTab={activeTab}
      navbar={
        <CareerNavbar
          entity="driver"
          id={profile.id}
          careerYears={profile.careerYears}
          season={season}
          shortName={profile.abbreviation}
          fullName={profile.fullName}
        />
      }
      hero={<DriverHero profile={profile} season={season} backdrop={backdrops?.[season] ?? null} />}
      overview={
        <>
          <DriverCareerStats totals={profile.careerTotals} />
          <DriverFamily family={profile.family} season={season} />
        </>
      }
      focusBar={<DriverProfileFocusBar profile={profile} season={season} />}
    >
      {children}
    </CareerProfileShell>
  );
}

/** Client frame of a driver page: reads season and tab from the URL. */
export function DriverProfileLayout(props: DriverProfileLayoutProps) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ink-1" aria-busy="true" />}>
      <DriverProfileFrame {...props} />
    </Suspense>
  );
}
