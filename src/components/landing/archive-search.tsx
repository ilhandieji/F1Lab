"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { constructorHref } from "@/lib/constructor/routes";
import { circuitHref } from "@/lib/circuit/routes";
import type { CircuitSearchHit } from "@/lib/circuit/types";
import type { ConstructorSearchHit } from "@/lib/constructor/types";
import { driverHref } from "@/lib/driver/routes";
import type { DriverSearchHit } from "@/lib/driver/types";
import { distinctFullName } from "@/lib/search/name-query";
import { DriverSearchMark, TeamSearchMark } from "./archive-search-hit-mark";
import { CountryFlag } from "@/components/chrome/country-flag";
import { focusRing } from "@/components/chrome/focus";

type ArchiveHit =
  | { kind: "driver"; hit: DriverSearchHit }
  | { kind: "constructor"; hit: ConstructorSearchHit }
  | { kind: "circuit"; hit: CircuitSearchHit };

function SearchFieldSkeleton() {
  return (
    <div
      className="mt-8 h-[3.25rem] max-w-xl rounded-2xl border border-line-strong bg-ink-3"
      aria-hidden="true"
    />
  );
}

type ArchiveSearchFieldProps = {
  variant?: "hero" | "nav";
  inputId?: string;
};

export function ArchiveSearchField({
  variant = "hero",
  inputId = "archive-search",
}: ArchiveSearchFieldProps) {
  const t = useTranslations("Search");
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ArchiveHit[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const driverResults = useMemo(
    () => results.filter((entry): entry is Extract<ArchiveHit, { kind: "driver" }> => entry.kind === "driver"),
    [results],
  );
  const teamResults = useMemo(
    () =>
      results.filter(
        (entry): entry is Extract<ArchiveHit, { kind: "constructor" }> => entry.kind === "constructor",
      ),
    [results],
  );
  const circuitResults = useMemo(
    () => results.filter((entry): entry is Extract<ArchiveHit, { kind: "circuit" }> => entry.kind === "circuit"),
    [results],
  );

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const fetchResults = useCallback((value: string) => {
    const trimmed = value.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setLoading(false);
      setActiveIndex(-1);
      return;
    }
    setLoading(true);
    Promise.all([
      fetch(`/api/drivers/search?q=${encodeURIComponent(trimmed)}`).then((response) => response.json()),
      fetch(`/api/constructors/search?q=${encodeURIComponent(trimmed)}`).then((response) =>
        response.json(),
      ),
      fetch(`/api/circuits/search?q=${encodeURIComponent(trimmed)}`).then((response) => response.json()),
    ])
      .then(([driversPayload, constructorsPayload, circuitsPayload]) => {
        const drivers = (driversPayload.drivers ?? []) as DriverSearchHit[];
        const constructors = (constructorsPayload.constructors ?? []) as ConstructorSearchHit[];
        const merged: ArchiveHit[] = [
          ...drivers.map((hit) => ({ kind: "driver" as const, hit })),
          ...constructors.map((hit) => ({ kind: "constructor" as const, hit })),
          ...((circuitsPayload.circuits ?? []) as CircuitSearchHit[]).map((hit) => ({
            kind: "circuit" as const,
            hit,
          })),
        ];
        setResults(merged);
        setActiveIndex(merged.length > 0 ? 0 : -1);
      })
      .catch(() => {
        setResults([]);
        setActiveIndex(-1);
      })
      .finally(() => setLoading(false));
  }, []);

  const scheduleSearch = useCallback(
    (value: string) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        fetchResults(value);
      }, 220);
    },
    [fetchResults],
  );

  const onChange = (value: string) => {
    setQuery(value);
    setOpen(true);
    if (value.trim().length < 2) {
      setResults([]);
      setLoading(false);
      setActiveIndex(-1);
    } else {
      setLoading(true);
    }
    scheduleSearch(value);
  };

  const onSelect = (entry: ArchiveHit) => {
    setOpen(false);
    if (entry.kind === "driver") {
      setQuery(entry.hit.name);
      router.push(driverHref(entry.hit.id));
      return;
    }
    setQuery(entry.hit.name);
    if (entry.kind === "circuit") {
      router.push(circuitHref(entry.hit.id));
      return;
    }
    router.push(constructorHref(entry.hit.id));
  };

  const optionId = (index: number) => `archive-search-option-${index}`;

  const moveActive = (index: number) => {
    if (results.length === 0) return;
    const next = (index + results.length) % results.length;
    setActiveIndex(next);
    requestAnimationFrame(() => {
      document.getElementById(optionId(next))?.scrollIntoView({ block: "nearest" });
    });
  };

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      moveActive(activeIndex < 0 ? 0 : activeIndex + 1);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      moveActive(activeIndex < 0 ? results.length - 1 : activeIndex - 1);
      return;
    }
    if ((event.key === "Home" || event.key === "End") && open && results.length > 0) {
      event.preventDefault();
      moveActive(event.key === "Home" ? 0 : results.length - 1);
      return;
    }
    if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
      return;
    }
    if (event.key === "Enter" && open && results[activeIndex]) {
      event.preventDefault();
      onSelect(results[activeIndex]);
    }
  };

  const renderOption = (entry: ArchiveHit) => {
    const index = results.indexOf(entry);
    const selected = index === activeIndex;
    const label = entry.hit.name;
    const secondary =
      entry.kind === "circuit"
        ? `${entry.hit.placeName}, ${entry.hit.countryName ?? ""}`
        : distinctFullName(entry.hit.name, entry.hit.fullName);
    return (
      <li key={`${entry.kind}-${entry.hit.id}`}>
        <button
          id={optionId(index)}
          type="button"
          role="option"
          aria-selected={selected}
          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-sm transition hover:bg-ink-4 ${focusRing} ${
            selected ? "bg-ink-4" : ""
          }`}
          onMouseEnter={() => setActiveIndex(index)}
          onClick={() => onSelect(entry)}
        >
          {entry.kind === "driver" ? (
            <DriverSearchMark
              fullName={entry.hit.name}
              abbreviation={entry.hit.abbreviation}
              portraitUrl={entry.hit.portraitUrl}
            />
          ) : entry.kind === "circuit" ? (
            <span
              aria-hidden="true"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line text-[10px] text-signal-ink font-semibold"
            >
              {entry.hit.totalRacesHeld}
            </span>
          ) : (
            <TeamSearchMark teamId={entry.hit.id} />
          )}
          <span className="min-w-0 flex-1">
            <span className="flex min-w-0 items-center gap-2">
              <CountryFlag
                alpha2={entry.kind === "driver" ? entry.hit.nationalityAlpha2 : entry.hit.countryAlpha2}
                name={
                  entry.kind === "driver"
                    ? entry.hit.nationality
                    : entry.kind === "circuit"
                      ? entry.hit.countryName
                      : entry.hit.country
                }
              />
              <span className="truncate font-semibold text-fg-1">{label}</span>
            </span>
            {secondary ? (
              <span className="mt-0.5 block truncate text-xs text-fg-3">{secondary}</span>
            ) : null}
            {entry.kind !== "circuit" && entry.hit.championshipWins > 0 ? (
              <span
                className={`mt-0.5 block text-[10px] font-medium ${
                  entry.kind === "driver" ? "text-signal-ink" : "text-fg-3"
                }`}
              >
                {t("titles", { count: entry.hit.championshipWins, code: entry.kind === "driver" ? "WDC" : "WCC" })}
              </span>
            ) : null}
          </span>
        </button>
      </li>
    );
  };

  const isNav = variant === "nav";

  return (
    <div
      ref={wrapperRef}
      className={`relative w-full ${isNav ? "z-50 max-w-none" : "mt-8 max-w-xl"}`}
    >
      <label htmlFor={inputId} className="sr-only">
        {t("label")}
      </label>
      <input
        id={inputId}
        type="search"
        value={query}
        placeholder={isNav ? t("placeholderNav") : t("placeholderHero")}
        autoComplete="off"
        className={`w-full border border-line bg-ink-2 text-fg-1 placeholder:text-fg-3 outline-none ring-signal/30 transition-colors duration-150 hover:border-line-strong focus:border-signal/60 focus:ring-2 ${
          isNav
            ? "h-9 rounded-[10px] px-3 text-sm"
            : "h-12 rounded-xl px-4 text-base"
        }`}
        onChange={(event) => onChange(event.target.value)}
        onInput={(event) => onChange(event.currentTarget.value)}
        onFocus={() => {
          setOpen(true);
          if (query.trim().length >= 2 && results.length === 0 && !loading) {
            fetchResults(query);
          }
        }}
        aria-expanded={open}
        aria-controls="archive-search-listbox"
        aria-autocomplete="list"
        aria-activedescendant={open && activeIndex >= 0 ? optionId(activeIndex) : undefined}
        role="combobox"
        onKeyDown={onInputKeyDown}
      />
      {open && (results.length > 0 || loading || query.trim().length >= 2) ? (
        <div
          id="archive-search-listbox"
          role="listbox"
          className={`absolute z-50 mt-2 w-[min(40rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-line bg-ink-2 shadow-xl ${
            isNav ? "end-0" : "start-0"
          }`}
        >
          {loading ? (
            <p className="px-3 py-2 text-sm text-fg-3">{t("searching")}</p>
          ) : (
            <div className="grid max-h-80 md:grid-cols-2 md:divide-x md:divide-line">
              <div className="min-w-0 overflow-y-auto p-2">
                <p className="px-3 py-1.5 text-xs font-medium text-fg-2">
                  {t("drivers")}
                </p>
                {driverResults.length === 0 ? (
                  <p className="px-3 py-2 text-sm text-fg-3">{t("noDrivers")}</p>
                ) : (
                  <ul role="group" aria-label={t("drivers")}>
                    {driverResults.map((entry) => renderOption(entry))}
                  </ul>
                )}
              </div>
              <div className="min-w-0 overflow-y-auto border-t border-line p-2 md:border-t-0">
                <p className="px-3 py-1.5 text-xs font-medium text-fg-2">
                  {t("teams")}
                </p>
                {teamResults.length === 0 ? (
                  <p className="px-3 py-2 text-sm text-fg-3">{t("noTeams")}</p>
                ) : (
                  <ul role="group" aria-label={t("teams")}>
                    {teamResults.map((entry) => renderOption(entry))}
                  </ul>
                )}
                {circuitResults.length > 0 ? (
                  <>
                    <p className="mt-2 px-3 py-1.5 text-xs font-medium text-fg-2">
                      {t("circuits")}
                    </p>
                    <ul role="group" aria-label={t("circuits")}>
                      {circuitResults.map((entry) => renderOption(entry))}
                    </ul>
                  </>
                ) : null}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

export function ArchiveSearch() {
  return (
    <Suspense fallback={<SearchFieldSkeleton />}>
      <ArchiveSearchField variant="hero" />
    </Suspense>
  );
}
