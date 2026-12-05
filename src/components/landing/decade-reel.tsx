"use client";

import { useLayoutEffect, useRef } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { focusRing } from "@/components/chrome/focus";
import { Link } from "@/i18n/navigation";
import { decadeStill } from "@/lib/cinema/stills";
import { driverHref } from "@/lib/driver/routes";
import { seasonHref } from "@/lib/grid/seasons";
import type { DecadeFacts } from "@/lib/landing/landing-data";

gsap.registerPlugin(ScrollTrigger);

/**
 * The decades as a film strip: on wide screens the section pins and the frames travel sideways
 * with scroll, a timecode bar tracking progress. On small screens and under reduced motion the
 * frames simply stack.
 */
export function DecadeReel({ decades }: { decades: DecadeFacts[] }) {
  const t = useTranslations("Landing");
  const stills = useTranslations("Stills");
  const locale = useLocale();
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const readout = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const root = section.current;
    const strip = track.current;
    if (!root || !strip) return;
    const media = gsap.matchMedia();
    media.add("(min-width: 900px) and (prefers-reduced-motion: no-preference)", () => {
      const rtl = document.documentElement.dir === "rtl";
      const distance = () => strip.scrollWidth - window.innerWidth;
      const frames = gsap.utils.toArray<HTMLElement>("[data-frame]", strip);
      const tween = gsap.to(strip, {
        x: () => (rtl ? distance() : -distance()),
        ease: "none",
        scrollTrigger: {
          trigger: root,
          pin: true,
          scrub: 0.7,
          end: () => `+=${distance()}`,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (progress.current) progress.current.style.transform = `scaleX(${self.progress})`;
            const index = Math.min(frames.length - 1, Math.round(self.progress * (frames.length - 1)));
            if (readout.current) readout.current.textContent = `${String(index + 1).padStart(2, "0")} / ${String(frames.length).padStart(2, "0")}`;
          },
        },
      });
      // Each frame's photo drifts slightly against the travel, like a camera tracking the car.
      for (const frame of frames) {
        const copy = frame.querySelector("[data-frame-copy]");
        if (copy) {
          gsap.from(copy.children, {
            opacity: 0,
            y: 28,
            stagger: 0.06,
            ease: "expo.out",
            duration: 1,
            scrollTrigger: { trigger: frame, containerAnimation: tween, start: "left 65%", toggleActions: "play none none reverse" },
          });
        }
        const photo = frame.querySelector("[data-frame-photo]");
        if (!photo) continue;
        gsap.fromTo(
          photo,
          { xPercent: rtl ? -6 : 6 },
          {
            xPercent: rtl ? 6 : -6,
            ease: "none",
            scrollTrigger: { trigger: frame, containerAnimation: tween, start: "left right", end: "right left", scrub: true },
          },
        );
      }
      return () => tween.kill();
    });
    return () => media.revert();
  }, [locale]);

  return (
    <section ref={section} aria-labelledby="reel-title" className="relative overflow-hidden bg-ink-0">
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-4 pt-20 md:px-8">
        <h2 id="reel-title" className="t-kicker flex items-center gap-2 text-fg-2">
          <span className="tally" aria-hidden="true" />
          {t("reelTitle")}
        </h2>
        <span ref={readout} className="t-slate hidden md:inline" dir="ltr">
          01 / {String(decades.length).padStart(2, "0")}
        </span>
      </div>

      <div ref={track} className="flex flex-col md:h-[100svh] md:w-max md:flex-row">
        {decades.map((d, index) => {
          const still = decadeStill(d.decade);
          return (
            <article
              key={d.decade}
              data-frame
              className="relative isolate h-[86svh] min-h-[32rem] w-full overflow-hidden md:h-full md:w-[100vw]"
            >
              <div data-frame-photo className="absolute inset-[-4%]">
                <Image src={still.src} alt={stills(still.id)} fill sizes="100vw" className="object-cover" />
              </div>
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[linear-gradient(0deg,var(--color-ink-0)_0%,rgb(5_6_9/0.72)_34%,rgb(5_6_9/0.15)_70%),linear-gradient(90deg,rgb(5_6_9/0.55),transparent_55%)] rtl:bg-[linear-gradient(0deg,var(--color-ink-0)_0%,rgb(5_6_9/0.72)_34%,rgb(5_6_9/0.15)_70%),linear-gradient(270deg,rgb(5_6_9/0.55),transparent_55%)]"
              />
              <div data-frame-copy className="relative z-10 flex h-full flex-col justify-end px-4 pb-16 md:px-16 md:pb-24">
                <p className="t-slate flex items-center gap-2" dir="ltr">
                  <span className="text-signal-ink">{String(index + 1).padStart(2, "0")}</span>
                  <span>
                    {d.firstYear}–{d.lastYear}
                  </span>
                </p>
                <h3 className="t-display mt-3 text-7xl text-fg-1 md:text-[9rem]">{t("decadeLabel", { decade: d.decade })}</h3>
                <dl className="mt-6 grid max-w-3xl grid-cols-2 gap-x-8 gap-y-4 md:grid-cols-4">
                  <Fact label={t("races")} value={d.races} />
                  <Fact label={t("circuits")} value={d.circuits} />
                  {d.topWinner ? (
                    <Fact label={t("mostWins")} value={d.topWinner.wins}>
                      <Link href={driverHref(d.topWinner.id)} lang="en" className={`hover:text-fg-1 ${focusRing}`}>
                        {d.topWinner.name}
                      </Link>
                    </Fact>
                  ) : null}
                  {d.topChampion ? (
                    <Fact label={t("mostTitles")} value={d.topChampion.titles}>
                      <Link href={driverHref(d.topChampion.id)} lang="en" className={`hover:text-fg-1 ${focusRing}`}>
                        {d.topChampion.name}
                      </Link>
                    </Fact>
                  ) : null}
                </dl>
                <Link
                  href={seasonHref(d.firstYear)}
                  className={`mt-8 inline-flex w-fit items-center gap-2 border-b border-line-strong pb-1 text-sm text-fg-1 transition-colors duration-150 hover:border-signal ${focusRing}`}
                >
                  {t("openDecade", { year: d.firstYear })}
                  <span aria-hidden="true" className="rtl:-scale-x-100">→</span>
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 z-20 hidden h-px bg-line md:block">
        <span ref={progress} className="block h-px origin-left bg-signal rtl:origin-right" style={{ transform: "scaleX(0)" }} />
      </div>
    </section>
  );
}

function Fact({ label, value, children }: { label: string; value: number; children?: React.ReactNode }) {
  return (
    <div>
      <dt className="t-kicker">{label}</dt>
      <dd className="mt-1 text-sm text-fg-2">
        <span className="figure me-2 text-2xl text-fg-1">{value}</span>
        {children}
      </dd>
    </div>
  );
}
