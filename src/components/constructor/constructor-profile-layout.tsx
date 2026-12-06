"use client";

import { Suspense, type ReactNode } from "react";
import { CareerNavbar } from "@/components/career/career-navbar";
import { CareerProfileShell } from "@/components/career/career-profile-shell";
import { useCareerNavigation, useCareerSearchState } from "@/components/career/use-year-navigation";
import { ConstructorProfileFocusBar } from "@/components/career/profile-focus-bar";
import type { ConstructorProfile } from "@/lib/constructor/types";
import { ConstructorCareerStats } from "./constructor-career-stats";
import { ConstructorChronology } from "./constructor-chronology";
import { ConstructorHero, type HeroBackdrop } from "./constructor-hero";
import { ConstructorSeasonRail, type ConstructorSeasonMark } from "./constructor-season-rail";

type ConstructorProfileLayoutProps = {
  profile: ConstructorProfile;
  seasonMarks: ConstructorSeasonMark[];
  backdrop?: HeroBackdrop | null;
  children: ReactNode;
};

function ConstructorProfileFrame({ profile, seasonMarks, backdrop, children }: ConstructorProfileLayoutProps) {
  const { season, activeTab } = useCareerSearchState(profile);
  const { hrefFor, navigate } = useCareerNavigation("constructor", profile.id, profile.careerYears, season);
  return (
    <CareerProfileShell
      entity="constructor"
      id={profile.id}
      careerYears={profile.careerYears}
      season={season}
      activeTab={activeTab}
      navbar={
        <CareerNavbar
          entity="constructor"
          id={profile.id}
          careerYears={profile.careerYears}
          season={season}
          shortName={profile.name}
          fullName={profile.fullName}
        />
      }
      hero={<ConstructorHero profile={profile} season={season} backdrop={backdrop} />}
      overview={
        <>
          <ConstructorSeasonRail season={season} marks={seasonMarks} hrefFor={hrefFor} navigate={navigate} />
          <ConstructorCareerStats totals={profile.careerTotals} />
          <ConstructorChronology links={profile.chronology} />
        </>
      }
      focusBar={<ConstructorProfileFocusBar profile={profile} season={season} />}
    >
      {children}
    </CareerProfileShell>
  );
}

/** Client frame of a constructor page: reads season and tab from the URL. */
export function ConstructorProfileLayout(props: ConstructorProfileLayoutProps) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ink-1" aria-busy="true" />}>
      <ConstructorProfileFrame {...props} />
    </Suspense>
  );
}
