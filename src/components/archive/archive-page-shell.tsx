import type { ReactNode } from "react";
import { archiveMainClass } from "@/lib/layout";

type ArchivePageShellProps = {
  header: ReactNode;
  children: ReactNode;
  mainId?: string;
};

/** Page frame shared by race, circuit, records and manufacturer pages. */
export function ArchivePageShell({ header, children, mainId = "main-content" }: ArchivePageShellProps) {
  return (
    <div className="relative min-h-screen bg-[#07080c] text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(239,68,68,0.12),transparent_28%),radial-gradient(circle_at_90%_10%,rgba(220,38,38,0.08),transparent_24%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-15 [background-image:linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px)] [background-size:24px_24px]"
      />
      {header}
      <main id={mainId} className={`${archiveMainClass} pt-6`}>
        {children}
      </main>
    </div>
  );
}
