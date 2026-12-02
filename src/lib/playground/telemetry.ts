/** Telemetry maths for the Playground (pure, no I/O). */

export type CarSample = { date: string; speed: number; throttle: number; brake: number; n_gear: number; rpm: number; drs?: number };

export type TracePoint = { t: number; distance: number; speed: number; throttle: number; brake: number; gear: number; rpm: number };

/** Time since lap start (s) and distance (m) by trapezoidal integration of speed (km/h). */
export function buildTrace(samples: readonly CarSample[], lapStartIso: string): TracePoint[] {
  const start = Date.parse(lapStartIso);
  const sorted = [...samples].sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  const out: TracePoint[] = [];
  let distance = 0;
  for (let i = 0; i < sorted.length; i += 1) {
    const s = sorted[i]!;
    const t = (Date.parse(s.date) - start) / 1000;
    if (i > 0) {
      const prev = sorted[i - 1]!;
      const dt = (Date.parse(s.date) - Date.parse(prev.date)) / 1000;
      distance += (((prev.speed + s.speed) / 2) * dt) / 3.6;
    }
    out.push({ t, distance, speed: s.speed, throttle: s.throttle, brake: s.brake > 0 ? 100 : 0, gear: s.n_gear, rpm: s.rpm });
  }
  return out;
}

/** Linear interpolation of elapsed time at a given distance along a trace. */
export function timeAtDistance(trace: readonly TracePoint[], distance: number): number | null {
  if (trace.length === 0 || distance < trace[0]!.distance || distance > trace[trace.length - 1]!.distance) return null;
  let lo = 0;
  let hi = trace.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (trace[mid]!.distance <= distance) lo = mid;
    else hi = mid;
  }
  const a = trace[lo]!;
  const b = trace[hi]!;
  if (b.distance === a.distance) return a.t;
  return a.t + ((distance - a.distance) / (b.distance - a.distance)) * (b.t - a.t);
}

/** Gap of trace B to trace A in seconds along B's distance (positive = B slower). */
export function deltaSeries(a: readonly TracePoint[], b: readonly TracePoint[]): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (const point of b) {
    const ta = timeAtDistance(a, point.distance);
    if (ta !== null) out.push([Math.round(point.distance), Math.round((point.t - ta) * 1000) / 1000]);
  }
  return out;
}

type OpenF1Lap = { lap_number: number; lap_duration: number | null; date_start: string | null; is_pit_out_lap?: boolean };

/** The requested lap, or the fastest timed lap that is not an out-lap. */
export function pickLap(laps: readonly OpenF1Lap[], lapNumber: number | "fastest"): OpenF1Lap | null {
  const timed = laps.filter((l) => l.lap_duration && l.date_start);
  if (lapNumber !== "fastest") return timed.find((l) => l.lap_number === lapNumber) ?? null;
  return timed.filter((l) => !l.is_pit_out_lap).sort((x, y) => (x.lap_duration ?? 0) - (y.lap_duration ?? 0))[0] ?? null;
}
