/** Pure helpers for the historical weather importer. */

/** Race start hour in UTC: the recorded start time, or about 14:00 local estimated from longitude. */
export function raceStartHourUtc(time, longitude) {
  if (typeof time === "string" && /^\d{2}:\d{2}$/.test(time)) return Number(time.slice(0, 2));
  const offset = Math.round(Number(longitude) / 15);
  return (((14 - offset) % 24) + 24) % 24;
}

const avg = (values) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : null);
const round1 = (value) => (value === null ? null : Math.round(value * 10) / 10);

/**
 * Summarise Open-Meteo hourly data (GMT) over the race window: mean temperature, humidity and wind,
 * total precipitation and the most severe WMO weather code.
 */
export function summarizeRaceWindow(hourly, date, startHourUtc, hours = 2) {
  if (!hourly?.time) return null;
  const indexes = [];
  for (let h = 0; h < hours; h += 1) {
    const hour = startHourUtc + h;
    const day = new Date(Date.parse(`${date}T00:00:00Z`) + Math.floor(hour / 24) * 86_400_000).toISOString().slice(0, 10);
    const stamp = `${day}T${String(hour % 24).padStart(2, "0")}:00`;
    const index = hourly.time.indexOf(stamp);
    if (index !== -1) indexes.push(index);
  }
  if (!indexes.length) return null;
  const pick = (key) => indexes.map((i) => hourly[key]?.[i]).filter((v) => typeof v === "number");
  const precipitation = pick("precipitation");
  const codes = pick("weather_code");
  const total = precipitation.length ? precipitation.reduce((a, b) => a + b, 0) : null;
  return {
    air_temp_c: round1(avg(pick("temperature_2m"))),
    humidity_pct: round1(avg(pick("relative_humidity_2m"))),
    wind_speed_kmh: round1(avg(pick("wind_speed_10m"))),
    precipitation_mm: round1(total),
    rainfall: total !== null && total >= 0.2,
    weather_code: codes.length ? Math.max(...codes) : null,
  };
}
