import type { ReactNode } from "react";

type PanelProps = {
  kicker?: ReactNode;
  title: ReactNode;
  children: ReactNode;
  id?: string;
  role?: string;
  labelledBy?: string;
  actions?: ReactNode;
};

/** An unboxed section: hairline, slate kicker, display title, then the content on the page itself. */
export function Panel({ kicker, title, children, id, role, labelledBy, actions }: PanelProps) {
  return (
    <section id={id} role={role} aria-labelledby={labelledBy} data-reveal className="border-t border-line pt-5">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          {kicker ? (
            <span className="t-slate flex items-center gap-2 text-fg-3">
              <span className="tally" aria-hidden="true" />
              {kicker}
            </span>
          ) : null}
          <h2 className="t-title mt-1 text-2xl text-fg-1 md:text-3xl">{title}</h2>
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}
