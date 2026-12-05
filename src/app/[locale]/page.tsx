import { Suspense } from "react";
import { LandingHero } from "@/components/landing/landing-hero";

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ink-1" aria-busy="true" />}>
      <LandingHero />
    </Suspense>
  );
}
