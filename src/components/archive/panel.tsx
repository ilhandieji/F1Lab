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
      className="rounded-3xl border border-white/10 bg-white/3 p-4 md:p-5"
    >
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          {kicker ? (
            <span className="text-[11px] font-black uppercase tracking-[0.18em] text-red-400">{kicker}</span>
          ) : null}
          <h2 className="text-xl font-black tracking-[-0.04em] text-white">{title}</h2>
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}
