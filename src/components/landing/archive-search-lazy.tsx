"use client";

import dynamic from "next/dynamic";

function SearchMountPlaceholder() {
  return (
    <div
      className="mt-8 h-[3.25rem] max-w-xl rounded-2xl border border-line-strong bg-ink-3"
      aria-hidden="true"
    />
  );
}

export const ArchiveSearchLazy = dynamic(
  () => import("@/components/landing/archive-search").then((mod) => mod.ArchiveSearch),
  { ssr: false, loading: SearchMountPlaceholder },
);
