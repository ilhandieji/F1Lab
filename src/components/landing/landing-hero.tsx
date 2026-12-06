import { getTranslations } from "next-intl/server";
import { connection } from "next/server";
import { ArchiveHeader } from "@/components/layout/archive-header";
import { focusRing } from "@/components/ui/focus";
import { CinemaStill } from "@/components/media/still";
import { CountUp } from "@/components/motion/count-up";
import { TitleReveal } from "@/components/motion/title-reveal";
import { Link } from "@/i18n/navigation";
import { getStill } from "@/lib/cinema/stills";
import { FEATURED_CONSTRUCTOR_ID } from "@/lib/constructor/constants";
import { constructorHref } from "@/lib/constructor/routes";
import { FEATURED_DRIVER_ID } from "@/lib/driver/constants";
import { driverHref } from "@/lib/driver/routes";
import { FEATURED_SEASON } from "@/lib/grid/seasons";
import { getLandingData } from "@/server/queries/archive";
import { archiveMaxWidthClass } from "@/components/ui/layout-classes";
import { DecadeReel } from "./decade-reel";

const paths = [
  { id: "drivers", href: `/grid/${FEATURED_SEASON}?tab=drivers` },
  { id: "changes", href: `/grid/${FEATURED_SEASON}?tab=activity` },
  { id: "constructors", href: `/grid/${FEATURED_SEASON}?tab=constructors` },
  { id: "driver", href: driverHref(FEATURED_DRIVER_ID, FEATURED_SEASON) },
  { id: "team", href: constructorHref(FEATURED_CONSTRUCTOR_ID, FEATURED_SEASON) },
  { id: "calendar", href: `/grid/${FEATURED_SEASON}?tab=calendar` },
  { id: "circuits", href: "/circuit" },
  { id: "records", href: "/records" },
  { id: "playground", href: "/playground" },
] as const;

const FIGURES = ["seasons", "races", "drivers", "constructors", "circuits", "laps"] as const;

export const primaryButton = `inline-flex min-h-12 items-center rounded-[10px] bg-fg-1 px-5 text-sm font-medium text-ink-1 shadow-[inset_0_-1px_0_rgb(0_0_0/0.2)] transition-[background-color,transform] duration-150 hover:bg-white active:scale-[0.98] ${focusRing}`;
export const quietButton = `inline-flex min-h-12 items-center gap-2 rounded-[10px] border border-line-strong px-5 text-sm text-fg-1 transition-colors duration-150 hover:border-fg-3 hover:bg-ink-3 ${focusRing}`;

export async function LandingHero() {
  // Render per request (data stays cached) so builds without a database, like CI, succeed.
  await connection();
  const [t, stills, { figures, decades }] = await Promise.all([
    getTranslations("Landing"),
    getTranslations("Stills"),
    getLandingData(),
  ]);
  const hero = getStill("hero-sparks");
  const night = getStill("night-singapore");

  return (
    <main className="relative bg-ink-1 text-fg-1">
      <ArchiveHeader />

      {/* Title sequence */}
      <section aria-labelledby="landing-title" className="relative">
        <CinemaStill
          still={hero}
          alt={stills("hero-sparks")}
          slate={t("heroSlate")}
          textSide="bottom"
          priority
          objectPosition="58% 30%"
          className="h-[calc(100svh-3.5rem)] min-h-[36rem]"
        >
          <div aria-hidden="true" className="hero-letterbox pointer-events-none absolute inset-0 z-20">
            <span className="absolute inset-x-0 top-0 bg-ink-0" />
            <span className="absolute inset-x-0 bottom-0 bg-ink-0" />
          </div>
          <div className={`mx-auto flex h-full w-full ${archiveMaxWidthClass} flex-col justify-end px-4 pb-[12vh] md:px-6`}>
            <p className="t-kicker flex items-center gap-2 text-fg-2">
              <span className="tally" aria-hidden="true" />
              {t("kicker")}
            </p>
            <TitleReveal
              className="t-display mt-5 max-w-4xl text-6xl text-fg-1 sm:text-7xl md:text-8xl lg:text-[8.5rem]"
              delay={0.6}
            >
              <span id="landing-title" className="block">
                {t("titleLine1")}
              </span>
              <span className="block text-fg-2">{t("titleLine2")}</span>
            </TitleReveal>
            <p data-reveal style={{ ["--reveal-delay" as string]: "900ms" }} className="mt-6 max-w-xl text-base leading-7 text-fg-2 md:text-lg">
              {t("intro", { year: FEATURED_SEASON })}
            </p>
            <div data-reveal style={{ ["--reveal-delay" as string]: "1050ms" }} className="mt-8 flex flex-wrap gap-3">
              <Link href={`/grid/${FEATURED_SEASON}?tab=drivers`} className={primaryButton}>
                {t("cta", { year: FEATURED_SEASON })}
              </Link>
              <Link href="/playground" className={quietButton}>
                {t("playgroundCta")}
              </Link>
            </div>
          </div>
        </CinemaStill>
      </section>

      {/* Figures */}
      <section aria-labelledby="figures-title" className={`mx-auto w-full ${archiveMaxWidthClass} px-4 py-24 md:px-6 md:py-32`}>
        <h2 id="figures-title" data-reveal className="t-kicker flex items-center gap-2">
          <span className="tally" aria-hidden="true" />
          {t("figuresTitle")}
        </h2>
        <dl className="mt-10 grid grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-8 md:grid-cols-3 xl:grid-cols-6">
          {FIGURES.map((key, index) => (
            <div
              key={key}
              data-reveal
              style={{ ["--reveal-delay" as string]: `${index * 70}ms` }}
              className="min-w-0 border-t border-line pt-5"
            >
              <dt className="t-kicker">{t(`figure.${key}`)}</dt>
              <dd className="t-display mt-3 text-[clamp(1.75rem,9vw,3rem)] leading-none text-fg-1 md:text-6xl">
                <CountUp value={figures[key]} />
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <DecadeReel decades={decades} />

      {/* Chapters */}
      <section aria-labelledby="chapters-title" className={`mx-auto w-full ${archiveMaxWidthClass} px-4 py-24 md:px-6 md:py-32`}>
        <h2 id="chapters-title" data-reveal className="t-kicker flex items-center gap-2">
          <span className="tally" aria-hidden="true" />
          {t("chaptersTitle")}
        </h2>
        <ol className="mt-10 grid border-t border-line md:grid-cols-2 md:gap-x-12">
          {paths.map((path, index) => (
            <li key={path.href} data-reveal style={{ ["--reveal-delay" as string]: `${(index % 6) * 60}ms` }} className="border-b border-line">
              <Link
                href={path.href}
                className={`group grid grid-cols-[3rem_minmax(0,1fr)_1.5rem] items-baseline gap-4 py-6 transition-colors duration-200 hover:bg-ink-2 md:px-3 ${focusRing}`}
              >
                <span className="t-slate text-fg-3" dir="ltr">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span>
                  <span className="t-title block text-2xl text-fg-1 md:text-3xl">{t(`cards.${path.id}.title`)}</span>
                  <span className="mt-2 block text-sm leading-6 text-fg-2">{t(`cards.${path.id}.copy`)}</span>
                </span>
                <span
                  aria-hidden="true"
                  className="text-fg-3 transition-[transform,color] duration-200 group-hover:translate-x-1 group-hover:text-signal-ink rtl:-scale-x-100 rtl:group-hover:-translate-x-1"
                >
                  →
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      {/* Night shot */}
      <section aria-labelledby="night-title">
        <CinemaStill
          still={night}
          alt={stills("night-singapore")}
          slate="Marina Bay · Singapore"
          textSide="start"
          className="h-[88svh] min-h-[32rem]"
        >
          <div className={`mx-auto flex h-full w-full ${archiveMaxWidthClass} flex-col justify-center px-4 md:px-6`}>
            <h2 id="night-title" data-reveal className="t-display max-w-2xl text-5xl text-fg-1 md:text-7xl">
              {t("nightTitle", { count: figures.circuits })}
            </h2>
            <p data-reveal style={{ ["--reveal-delay" as string]: "120ms" }} className="mt-6 max-w-md text-base leading-7 text-fg-2">
              {t("nightCopy")}
            </p>
            <div data-reveal style={{ ["--reveal-delay" as string]: "220ms" }} className="mt-8 flex flex-wrap gap-3">
              <Link href="/circuit" className={primaryButton}>
                {t("nightCta")}
              </Link>
              <Link href="/records" className={quietButton}>
                {t("recordsCta")}
              </Link>
            </div>
          </div>
        </CinemaStill>
      </section>
    </main>
  );
}
