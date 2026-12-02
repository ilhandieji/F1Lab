"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { UnderlineTabs } from "@/components/chrome/underline-tabs";
import { usePathname, useRouter } from "@/i18n/navigation";
import { getPlaygroundSession, type PlaygroundManifest } from "@/lib/playground/duckdb";
import { CompareTab } from "./compare-tab";
import { LapsTab } from "./laps-tab";
import { SqlTab } from "./sql-tab";
import { TelemetryTab } from "./telemetry-tab";
import { WhatIfTab } from "./whatif-tab";

export const PLAYGROUND_TABS = ["sql", "compare", "whatif", "laps", "telemetry"] as const;
export type PlaygroundTabId = (typeof PLAYGROUND_TABS)[number];
const isTab = (v: string | null): v is PlaygroundTabId => PLAYGROUND_TABS.includes(v as PlaygroundTabId);

export function PlaygroundApp() {
  const t = useTranslations("Playground");
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const tabParam = params.get("tab");
  const tab: PlaygroundTabId = isTab(tabParam) ? tabParam : "sql";
  const [manifest, setManifest] = useState<PlaygroundManifest | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getPlaygroundSession()
      .then((s) => setManifest(s.manifest))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  const select = (id: PlaygroundTabId) => {
    const next = new URLSearchParams(params.toString());
    if (id === "sql") next.delete("tab");
    else next.set("tab", id);
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const years = manifest ? Array.from({ length: 2026 - 1950 + 1 }, (_, i) => 2026 - i) : [];

  return (
    <div className="grid gap-5">
      <div className="border-b border-white/10 pb-1">
        <UnderlineTabs
          tabs={PLAYGROUND_TABS.map((id) => ({ id, label: t(`tabs.${id}`) }))}
          activeId={tab}
          onSelect={select}
          idPrefix="playground"
          label={t("tabsLabel")}
        />
      </div>
      {error ? (
        <p role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
          {t("loadError")} <span dir="ltr" className="block text-xs text-red-200/70">{error}</span>
        </p>
      ) : !manifest ? (
        <p className="animate-pulse text-sm text-white/60" aria-live="polite">{t("starting")}</p>
      ) : (
        <div role="tabpanel" id={`playground-${tab}-panel`} aria-labelledby={`playground-${tab}-tab`}>
          {tab === "sql" ? <SqlTab manifest={manifest} /> : null}
          {tab === "compare" ? <CompareTab /> : null}
          {tab === "whatif" ? <WhatIfTab years={years} /> : null}
          {tab === "laps" ? <LapsTab /> : null}
          {tab === "telemetry" ? <TelemetryTab /> : null}
        </div>
      )}
    </div>
  );
}
