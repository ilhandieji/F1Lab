"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useState,
  type ReactNode,
  type TouchEvent,
} from "react";
import { useTranslations } from "next-intl";
import { DriverProfileFocusBar } from "@/components/chrome/profile-focus-bar";
import type { DriverProfile, DriverTabId } from "@/lib/driver/types";
import type { TeamBackdrop } from "@/lib/cinema/backdrops";
import { archiveMainClass } from "@/lib/layout";
import { DriverCareerStats } from "./driver-career-stats";
import { DriverFamily } from "./driver-family";
import { DriverHero } from "./driver-hero";
import { DriverNavbar } from "./driver-navbar";
import { useDriverNavigation } from "./use-driver-navigation";

type DriverProfileShellProps = {
  profile: DriverProfile;
  backdrops?: Record<number, TeamBackdrop>;
  season: number;
  activeTab: DriverTabId;
  children: ReactNode;
};

function DriverProfileShellBody({ profile, season, activeTab, backdrops, children }: DriverProfileShellProps) {
  const common = useTranslations("Common");
  const resultsOnly = activeTab === "races";
  const { previous, next, navigate } = useDriverNavigation(profile.id, profile.careerYears, season);
  const [announcement, setAnnouncement] = useState("");
  const [touchStart, setTouchStart] = useState<{ x: number; y: number } | null>(null);

  const goTo = useCallback(
    (targetSeason: number) => {
      setAnnouncement(common("seasonAnnouncement", { year: targetSeason }));
      navigate(targetSeason);
    },
    [common, navigate],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('[role="tablist"], [role="dialog"], input, textarea')) return;
      if (event.key === "ArrowLeft" && previous) {
        event.preventDefault();
        goTo(previous);
      }
      if (event.key === "ArrowRight" && next) {
        event.preventDefault();
        goTo(next);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goTo, next, previous]);

  const onTouchEnd = (event: TouchEvent<HTMLElement>) => {
    if (!touchStart) return;
    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - touchStart.x;
    const deltaY = touch.clientY - touchStart.y;
    setTouchStart(null);
    if (Math.abs(deltaX) < 72 || Math.abs(deltaX) < Math.abs(deltaY)) return;
    const targetSeason = deltaX < 0 ? next : previous;
    if (targetSeason) goTo(targetSeason);
  };

  return (
    <div
      className="relative min-h-screen bg-ink-1 text-fg-1"
      onTouchStart={(event) => {
        const target = event.target as HTMLElement;
        if (target.closest("a, button, [role=tablist], input, textarea")) return;
        const touch = event.touches[0];
        setTouchStart({ x: touch.clientX, y: touch.clientY });
      }}
      onTouchEnd={onTouchEnd}
    >

      <Suspense fallback={null}>
        <DriverNavbar profile={profile} season={season} />
      </Suspense>

      <div className="sr-only" aria-live="polite">{announcement}</div>

      {resultsOnly ? null : <DriverHero profile={profile} season={season} backdrop={backdrops?.[season] ?? null} />}
      <main id="driver-main-content" className={`${archiveMainClass} ${resultsOnly ? "" : "pt-10"}`}>
        {resultsOnly ? (
          <DriverProfileFocusBar profile={profile} season={season} />
        ) : (
          <>
            <DriverCareerStats totals={profile.careerTotals} />
            <DriverFamily family={profile.family} season={season} />
          </>
        )}
        <div className={resultsOnly ? "" : "mt-16"}>{children}</div>
      </main>
    </div>
  );
}

export function DriverProfileShell({
  profile,
  season,
  activeTab,
  backdrops,
  children,
}: DriverProfileShellProps) {
  return (
    <DriverProfileShellBody profile={profile} season={season} activeTab={activeTab} backdrops={backdrops}>
      {children}
    </DriverProfileShellBody>
  );
}
