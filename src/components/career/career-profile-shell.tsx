"use client";

import { Suspense, useCallback, useEffect, useState, type ReactNode, type TouchEvent } from "react";
import { useTranslations } from "next-intl";
import { archiveMainClass } from "@/components/ui/layout-classes";
import type { CareerEntity, CareerTabId } from "@/lib/routes/career";
import { useCareerNavigation } from "./use-year-navigation";

/** A horizontal swipe shorter than this is treated as a scroll, not a season change. */
const SWIPE_MIN_PX = 72;

type CareerProfileShellProps = {
  entity: CareerEntity;
  id: string;
  careerYears: number[];
  season: number;
  activeTab: CareerTabId;
  navbar: ReactNode;
  /** Shown on the season tab only. */
  hero: ReactNode;
  overview: ReactNode;
  /** Shown on the results tab instead of the hero and overview. */
  focusBar: ReactNode;
  children: ReactNode;
};

/**
 * Page frame shared by driver and constructor profiles: header, hero, overview and the season
 * content, plus arrow-key and swipe navigation between career seasons.
 */
export function CareerProfileShell({
  entity,
  id,
  careerYears,
  season,
  activeTab,
  navbar,
  hero,
  overview,
  focusBar,
  children,
}: CareerProfileShellProps) {
  const common = useTranslations("Common");
  const resultsOnly = activeTab === "races";
  const { previous, next, navigate } = useCareerNavigation(entity, id, careerYears, season);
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
      const targetSeason = event.key === "ArrowLeft" ? previous : event.key === "ArrowRight" ? next : null;
      if (!targetSeason) return;
      event.preventDefault();
      goTo(targetSeason);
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
    if (Math.abs(deltaX) < SWIPE_MIN_PX || Math.abs(deltaX) < Math.abs(deltaY)) return;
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
      <Suspense fallback={null}>{navbar}</Suspense>

      <div className="sr-only" aria-live="polite">
        {announcement}
      </div>

      {resultsOnly ? null : hero}
      <main id={`${entity}-main-content`} className={`${archiveMainClass} ${resultsOnly ? "" : "pt-10"}`}>
        {resultsOnly ? focusBar : overview}
        <div className={resultsOnly ? "" : "mt-16"}>{children}</div>
      </main>
    </div>
  );
}
