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

export function Panel({ kicker, title, children, id, role, labelledBy, actions }: PanelProps) {
  return (
    <section
      id={id}
      role={role}
      aria-labelledby={labelledBy}
      data-reveal
      className="rounded-2xl border border-line bg-ink-2 p-4 md:p-6"
    >
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
        <div>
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
