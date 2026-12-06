import { Suspense, type ReactNode } from "react";
import { ArchiveSearchNav } from "@/components/search/archive-search-nav";
import { archiveHeaderInnerClass } from "@/components/ui/layout-classes";
import { BrandLink } from "./brand-link";
import { LocaleSwitcher } from "./locale-switcher";

type ArchiveHeaderProps = {
  breadcrumb?: ReactNode;
  tabs?: ReactNode;
  yearControl?: ReactNode;
  showSearch?: boolean;
};

export function ArchiveHeader({
  breadcrumb,
  tabs,
  yearControl,
  showSearch = true,
}: ArchiveHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ink-1/90 backdrop-blur-md">
      <div className={archiveHeaderInnerClass}>
        {/* Mobile: brand row, search, optional tabs */}
        <div className="flex flex-col gap-1.5 md:hidden">
          {/* Wraps when the controls do not fit beside the brand (the career year picker on a phone),
              moving them to their own line instead of covering the logo. */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <div className="flex min-w-0 grow items-center gap-2">
              <BrandLink />
              {breadcrumb}
            </div>
            <div className="ms-auto flex shrink-0 items-center gap-2">
              {yearControl}
              <Suspense fallback={null}>
                <LocaleSwitcher />
              </Suspense>
            </div>
          </div>
          {showSearch ? <ArchiveSearchNav /> : null}
          {tabs ? <div className="min-w-0 overflow-x-auto pb-0.5">{tabs}</div> : null}
        </div>

        {/* Desktop: single row */}
        <div className="hidden min-h-11 items-center gap-3 md:flex">
          <div className="flex min-w-0 shrink-0 items-center gap-3">
            <BrandLink />
            {breadcrumb}
          </div>
          {tabs ? (
            <div className="min-w-0 flex-1 overflow-x-auto">{tabs}</div>
          ) : (
            <div className="min-w-0 flex-1" aria-hidden="true" />
          )}
          {showSearch ? (
            <div className="w-[min(20rem,22vw)] shrink-0">
              <ArchiveSearchNav />
            </div>
          ) : null}
          {yearControl ? <div className="shrink-0">{yearControl}</div> : null}
          <Suspense fallback={null}>
            <LocaleSwitcher />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
