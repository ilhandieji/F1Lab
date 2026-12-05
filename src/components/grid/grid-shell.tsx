"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useState,
  type ReactNode,
  type TouchEvent,
} from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { usePathname, useRouter } from "@/i18n/navigation";
import { adjacentSeasons, seasonHref } from "@/lib/grid/seasons";
import { isGridTabId, type GridTabId } from "@/lib/grid/types";
import { CinemaStill } from "@/components/cinema/still";
import { TitleReveal } from "@/components/motion/title-reveal";
import type { TeamBackdrop } from "@/lib/cinema/backdrops";
import { decadeStill } from "@/lib/cinema/stills";
import { SeasonNavbar } from "./season-navbar";
import { useSeasonNavigation } from "./use-season-navigation";

type GridShellProps = {
  year: number;
  /** Photo of the season's winningest team; the era still is used when there is none. */
  backdrop?: TeamBackdrop | null;
  children: ReactNode;
};

type GridShellBodyProps = GridShellProps & {
  activeTab: GridTabId;
  onSelectTab: (tab: GridTabId) => void;
  previous: number | null;
  next: number | null;
  hrefFor: (year: number) => string;
  navigate: (year: number) => void;
};

function GridShellBody({
  year,
  backdrop,
  children,
  activeTab,
  onSelectTab,
  previous,
  next,
  hrefFor,
  navigate,
}: GridShellBodyProps) {
  const t = useTranslations("Grid");
  const common = useTranslations("Common");
  const stills = useTranslations("Stills");
  const driverText = useTranslations("Driver");
  const era = decadeStill(year);
  const still = backdrop ?? era;
  const locale = useLocale();
  const [announcement, setAnnouncement] = useState("");
  const [touchStart, setTouchStart] = useState<{ x: number; y: number } | null>(null);

  const goTo = useCallback(
    (targetYear: number) => {
      setAnnouncement(common("seasonAnnouncement", { year: targetYear }));
      navigate(targetYear);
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
    const targetYear = deltaX < 0 ? next : previous;
    if (targetYear) goTo(targetYear);
  };

  return (
    <main
      className="relative isolate min-h-screen overflow-x-clip bg-ink-1 text-fg-1 selection:bg-signal/40"
      onTouchStart={(event) => {
        if (
          event.target instanceof Element &&
          event.target.closest(
            'a, button, input, textarea, [role="tablist"], [role="dialog"]',
          )
        ) {
          setTouchStart(null);
          return;
        }
        const touch = event.touches[0];
        setTouchStart({ x: touch.clientX, y: touch.clientY });
      }}
      onTouchEnd={onTouchEnd}
    >

      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      <SeasonNavbar
        year={year}
        previous={previous}
        next={next}
        hrefFor={hrefFor}
        navigate={goTo}
        activeTab={activeTab}
        onSelectTab={onSelectTab}
      />

      <CinemaStill
        key={backdrop ? `${backdrop.teamId}-${year}` : era.id}
        still={still}
        alt={backdrop ? driverText("teamCarAlt", { team: backdrop.teamName }) : stills(era.id)}
        slate={backdrop ? `Season ${year} · ${backdrop.teamName}` : `Season ${year}`}
        textSide="start"
        priority
        className="h-[58vh] min-h-[24rem] max-h-[44rem]"
      >
        <header className="mx-auto flex h-full w-full max-w-[88rem] flex-col justify-end px-4 pb-12 md:px-6 md:pb-16">
          <p className="t-kicker flex items-center gap-2">
            <span className="tally" aria-hidden="true" />
            {t("archiveKicker")}
          </p>
          <TitleReveal key={year} className="t-display mt-4 text-6xl text-fg-1 md:text-8xl">
            {locale === "fa" ? (
              <>
                {t("headingWord")} <bdi dir="ltr">{year}</bdi>
              </>
            ) : (
              <>
                <bdi dir="ltr">{year}</bdi> <span className="text-fg-2">{t("headingWord")}</span>
              </>
            )}
          </TitleReveal>
          <p className="mt-5 max-w-xl text-sm leading-7 text-fg-2 md:text-base">{t("intro")}</p>
        </header>
      </CinemaStill>

      <div className="mx-auto w-full max-w-[88rem] px-4 pb-16 pt-8 md:px-6">
        <div id="grid-main-content">{children}</div>
      </div>
    </main>
  );
}

function GridShellStatic({ year, backdrop, children }: GridShellProps) {
  const { previous, next } = adjacentSeasons(year);
  const hrefFor = (targetYear: number) => seasonHref(targetYear);

  return (
    <GridShellBody
      year={year}
      backdrop={backdrop}
      previous={previous}
      next={next}
      hrefFor={hrefFor}
      navigate={() => {}}
      activeTab="drivers"
      onSelectTab={() => {}}
    >
      {children}
    </GridShellBody>
  );
}

function GridShellConnected({ year, backdrop, children }: GridShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabValue = searchParams.get("tab");
  const activeTab = isGridTabId(tabValue) ? tabValue : "drivers";
  const { previous, next, hrefFor, navigate } = useSeasonNavigation(year);

  const onSelectTab = useCallback(
    (tab: GridTabId) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("tab", tab);
      router.replace(`${pathname}?${params}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  return (
    <GridShellBody
      year={year}
      backdrop={backdrop}
      previous={previous}
      next={next}
      hrefFor={hrefFor}
      navigate={navigate}
      activeTab={activeTab}
      onSelectTab={onSelectTab}
    >
      {children}
    </GridShellBody>
  );
}

export function GridShell({ year, backdrop, children }: GridShellProps) {
  return (
    <Suspense fallback={<GridShellStatic year={year} backdrop={backdrop}>{children}</GridShellStatic>}>
      <GridShellConnected year={year} backdrop={backdrop}>{children}</GridShellConnected>
    </Suspense>
  );
}
