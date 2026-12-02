import { useTranslations } from "next-intl";
import type { RaceWeather } from "@/lib/race/race-laps";

export function RaceWeatherCard({ weather }: { weather: RaceWeather }) {
  const t = useTranslations("Race");
  const items: Array<[string, string | null]> = [
    [t("airTemp"), weather.airTempC === null ? null : t("celsius", { value: weather.airTempC })],
    [t("trackTemp"), weather.trackTempC === null ? null : t("celsius", { value: weather.trackTempC })],
    [t("humidity"), weather.humidityPct === null ? null : t("percent", { value: weather.humidityPct })],
    [t("wind"), weather.windKmh === null ? null : t("kmh", { value: weather.windKmh })],
    [
      t("rain"),
      weather.rainfall === null
        ? null
        : weather.rainfall
          ? weather.precipitationMm
            ? `${t("wet")} · ${t("mm", { value: weather.precipitationMm })}`
            : t("wet")
          : t("dry"),
    ],
  ];
  return (
    <section aria-label={t("weather")} className="mt-4 rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-white/60">{t("weather")}</h2>
        <p className="text-[11px] text-white/45">
          {weather.source === "openf1" ? t("weatherSourceOpenf1") : t("weatherSourceEra5")}
        </p>
      </div>
      <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
        {items
          .filter(([, value]) => value !== null)
          .map(([label, value]) => (
            <div key={label}>
              <dt className="text-[10px] uppercase tracking-[0.12em] text-white/50">{label}</dt>
              <dd className={`text-sm font-bold ${label === t("rain") && weather.rainfall ? "text-sky-300" : "text-white"}`}>
                {value}
              </dd>
            </div>
          ))}
      </dl>
    </section>
  );
}
