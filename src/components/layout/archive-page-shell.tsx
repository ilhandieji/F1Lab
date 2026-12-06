import type { ReactNode } from "react";
import { archiveMainClass } from "@/components/ui/layout-classes";

type ArchivePageShellProps = {
  header: ReactNode;
  /** Full-bleed opening shot under the header. */
  hero?: ReactNode;
  children: ReactNode;
  mainId?: string;
};

/** Page frame shared by race, circuit, records and manufacturer pages. */
export function ArchivePageShell({ header, hero, children, mainId = "main-content" }: ArchivePageShellProps) {
  return (
    <div className="relative min-h-screen bg-ink-1 text-fg-1">
      {header}
      {hero}
      <main id={mainId} className={`${archiveMainClass} ${hero ? "pt-10 md:pt-14" : "pt-6"}`}>
        {children}
      </main>
    </div>
  );
}
