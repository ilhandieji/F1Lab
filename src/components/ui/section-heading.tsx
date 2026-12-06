import type { ReactNode } from "react";

type SectionHeadingProps = {
  /** Two-digit chapter number shown in the slate, e.g. 1 -> "01". */
  index?: number;
  kicker?: ReactNode;
  title: ReactNode;
  id?: string;
  aside?: ReactNode;
  as?: "h2" | "h3";
};

/** Chapter heading used across archive pages: slate line, display title, optional figure on the end side. */
export function SectionHeading({ index, kicker, title, id, aside, as: Tag = "h2" }: SectionHeadingProps) {
  return (
    <div data-reveal className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-t border-line pt-5">
      <div className="min-w-0">
        {index !== undefined || kicker ? (
          <p className="t-slate flex items-center gap-2 text-fg-3">
            <span className="tally" aria-hidden="true" />
            {index !== undefined ? <span dir="ltr">{String(index).padStart(2, "0")}</span> : null}
            {index !== undefined && kicker ? <span aria-hidden="true">·</span> : null}
            {kicker}
          </p>
        ) : null}
        <Tag id={id} className="t-title mt-2 text-3xl text-fg-1 md:text-4xl">
          {title}
        </Tag>
      </div>
      {aside}
    </div>
  );
}
