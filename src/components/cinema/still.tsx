import Image from "next/image";
import type { ReactNode } from "react";
import type { Still } from "@/lib/cinema/stills";

type CinemaStillProps = {
  /** Null renders a title card: black frame with a large monogram, for when no fitting photo exists. */
  still: { src: string; credit: string; pageUrl: string; width?: number; height?: number } | null;
  /** Letters or number set huge and faint on a title card. */
  monogram?: string;
  alt: string;
  /** Mono caption in the corner, e.g. "R22 · Yas Marina · 2021-12-12". */
  slate?: ReactNode;
  priority?: boolean;
  /** Which side of the frame the overlaid text sits on; that side is darkened. */
  textSide?: "start" | "end" | "bottom";
  className?: string;
  children?: ReactNode;
  objectPosition?: string;
  /** Darken the whole frame so a foreground subject (portrait, logo) carries the scene. */
  dim?: boolean;
};

/**
 * A full-bleed photograph treated as a film still: slow push-in when it enters,
 * scrims that fade the frame into the page, the slate caption and the photo credit.
 */
export function CinemaStill({
  still,
  alt,
  slate,
  priority = false,
  textSide = "bottom",
  className = "",
  children,
  objectPosition = "center",
  dim = false,
  monogram,
}: CinemaStillProps) {
  const scrim =
    textSide === "start"
      ? "bg-[linear-gradient(90deg,var(--color-ink-1)_0%,rgb(10_11_16/0.82)_32%,rgb(10_11_16/0.1)_70%)] rtl:bg-[linear-gradient(270deg,var(--color-ink-1)_0%,rgb(10_11_16/0.82)_32%,rgb(10_11_16/0.1)_70%)]"
      : textSide === "end"
        ? "bg-[linear-gradient(270deg,var(--color-ink-1)_0%,rgb(10_11_16/0.82)_32%,rgb(10_11_16/0.1)_70%)] rtl:bg-[linear-gradient(90deg,var(--color-ink-1)_0%,rgb(10_11_16/0.82)_32%,rgb(10_11_16/0.1)_70%)]"
        : "bg-[linear-gradient(0deg,var(--color-ink-1)_0%,rgb(10_11_16/0.7)_38%,rgb(10_11_16/0.05)_75%)]";

  return (
    <figure data-reveal="fade" className={`relative isolate m-0 overflow-hidden bg-ink-0 ${className}`}>
      {still ? (
      <div className="still-push absolute inset-0">
        <Image
          src={still.src}
          alt={alt}
          fill
          priority={priority}
          sizes="100vw"
          // Remote Commons thumbnails are already sized; let the browser fetch them directly.
          unoptimized={/^https?:/.test(still.src)}
          className="object-cover"
          style={{ objectPosition }}
        />
      </div>
      ) : (
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden bg-ink-0">
          {monogram ? (
            <span
              dir="ltr"
              className="still-push t-display absolute -bottom-[0.18em] end-[-0.04em] select-none text-[min(48vw,36rem)] leading-none text-fg-1/[0.05]"
            >
              {monogram}
            </span>
          ) : null}
          <span className="absolute inset-x-0 top-1/2 h-px bg-line" />
        </div>
      )}
      {dim ? <div aria-hidden="true" className="absolute inset-0 bg-ink-1/55" /> : null}
      <div aria-hidden="true" className={`absolute inset-0 ${scrim}`} />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-32 bg-[linear-gradient(180deg,var(--color-ink-1),transparent)]"
      />
      <div className="relative z-10 h-full">{children}</div>
      {slate ? (
        <div className="t-slate pointer-events-none absolute end-4 top-20 z-10 flex items-center gap-2 md:end-6">
          <span className="tally" aria-hidden="true" />
          <span dir="ltr">{slate}</span>
        </div>
      ) : null}
      {still ? (
      <figcaption className="absolute bottom-3 end-4 z-10 max-w-[min(28rem,70%)] truncate text-[10px] leading-4 text-fg-3 md:end-6">
        <a
          href={still.pageUrl}
          target="_blank"
          rel="noopener noreferrer"
          lang="en"
          dir="ltr"
          className="transition-colors duration-150 hover:text-fg-1"
        >
          {still.credit}
        </a>
      </figcaption>
      ) : null}
    </figure>
  );
}

export type { Still };
