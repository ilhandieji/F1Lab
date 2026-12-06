"use client";

import { Suspense } from "react";
import { ArchiveSearchField } from "./archive-search";

function SearchNavSkeleton() {
  return (
    <div
      className="h-8 w-full rounded-xl border border-line-strong bg-ink-3"
      aria-hidden="true"
    />
  );
}

export function ArchiveSearchNav() {
  return (
    <Suspense fallback={<SearchNavSkeleton />}>
      <ArchiveSearchField inputId="archive-search-nav" />
    </Suspense>
  );
}
