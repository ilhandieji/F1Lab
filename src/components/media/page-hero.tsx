import type { ReactNode } from "react";
import { TitleReveal } from "@/components/motion/title-reveal";
import { archiveMaxWidthClass } from "@/components/ui/layout-classes";
import { CinemaStill } from "./still";

type PageHeroProps = {
  still: { src: string; credit: string; pageUrl: string };
  alt: string;
  slate?: ReactNode;
  kicker?: ReactNode;
  title: ReactNode;
  /** `lang` of the title when it is a proper name in Latin script. */
  titleLang?: string;
  subtitle?: ReactNode;
  children?: ReactNode;
  size?: "tall" | "medium";
  objectPosition?: string;
  priority?: boolean;
};

/** Opening shot of an archive page: a still, the slate, and the title rising out of a mask. */
export function PageHero({
  still,
  alt,
  slate,
  kicker,
  title,
  titleLang,
  subtitle,
  children,
  size = "medium",
  objectPosition,
  priority = true,
}: PageHeroProps) {
  return (
    <CinemaStill
      still={still}
      alt={alt}
      slate={slate}
      textSide="start"
      priority={priority}
      objectPosition={objectPosition}
      className={size === "tall" ? "h-[72svh] min-h-[28rem]" : "h-[56svh] min-h-[24rem] max-h-[40rem]"}
    >
      <div className={`mx-auto flex h-full w-full ${archiveMaxWidthClass} flex-col justify-end px-4 pb-12 md:px-6 md:pb-16`}>
        {kicker ? (
          <p className="t-kicker flex items-center gap-2 text-fg-2">
            <span className="tally" aria-hidden="true" />
            {kicker}
          </p>
        ) : null}
        <TitleReveal className="t-display mt-4 max-w-5xl text-5xl text-fg-1 md:text-7xl lg:text-8xl">
          <span lang={titleLang}>{title}</span>
        </TitleReveal>
        {subtitle ? (
          <div data-reveal style={{ ["--reveal-delay" as string]: "500ms" }} className="mt-4 max-w-2xl text-sm leading-7 text-fg-2 md:text-base">
            {subtitle}
          </div>
        ) : null}
        {children}
      </div>
    </CinemaStill>
  );
}
