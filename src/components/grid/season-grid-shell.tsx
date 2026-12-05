"use client";

import { Suspense, type ReactNode } from "react";
import { useParams } from "next/navigation";
import type { TeamBackdrop } from "@/lib/cinema/backdrops";
import { GridShell } from "./grid-shell";
import { parseSeasonYear } from "@/lib/grid/seasons";

type SeasonGridShellProps = {
  initialYear: number;
  backdrop?: TeamBackdrop | null;
  children: ReactNode;
};

function SeasonGridShellInner({ initialYear, backdrop, children }: SeasonGridShellProps) {
  const params = useParams();
  const slug = typeof params.slug === "string" ? params.slug : "";
  const year = parseSeasonYear(slug) ?? initialYear;

  return (
    <GridShell year={year} backdrop={year === initialYear ? backdrop : null}>
      {children}
    </GridShell>
  );
}

export function SeasonGridShell({ initialYear, backdrop, children }: SeasonGridShellProps) {
  return (
    <Suspense fallback={<GridShell year={initialYear} backdrop={backdrop}>{children}</GridShell>}>
      <SeasonGridShellInner initialYear={initialYear} backdrop={backdrop}>{children}</SeasonGridShellInner>
    </Suspense>
  );
}
