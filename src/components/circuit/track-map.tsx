import { getTranslations } from "next-intl/server";
import { getCircuitGeometry } from "@/lib/circuit/circuit-geometry";

const SIZE = 320;
const PAD = 16;

/** Project a LineString of [lon, lat] into an SVG path (equirectangular, scaled by cos(latitude)). */
export function trackPath(coordinates: ReadonlyArray<readonly [number, number]>) {
  const meanLat = coordinates.reduce((sum, [, lat]) => sum + lat, 0) / coordinates.length;
  const k = Math.cos((meanLat * Math.PI) / 180);
  const pts = coordinates.map(([lon, lat]) => [lon * k, -lat] as const);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = (SIZE - PAD * 2) / Math.max(maxX - minX, maxY - minY);
  const offX = (SIZE - (maxX - minX) * scale) / 2;
  const offY = (SIZE - (maxY - minY) * scale) / 2;
  const svg = pts.map(([x, y]) => [offX + (x - minX) * scale, offY + (y - minY) * scale] as const);
  return {
    d: svg.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" "),
    start: svg[0]!,
  };
}

export async function TrackMap({ circuitId, name }: { circuitId: string; name: string }) {
  const [geometry, t] = await Promise.all([getCircuitGeometry(circuitId), getTranslations("Circuit")]);
  if (!geometry) return null;
  const { d, start } = trackPath(geometry.coordinates);
  return (
    <figure className="rounded-2xl border border-white/10 bg-black/20 p-3">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={t("mapLabel", { name })} className="mx-auto h-auto w-full max-w-[20rem]">
        <path d={d} fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={start[0]} cy={start[1]} r={6} fill="#ef4444" stroke="#16161a" strokeWidth={2} />
      </svg>
      <figcaption className="mt-2 text-center text-[11px] text-white/45">
        {t("mapCredit")}{" "}
        <a
          href="https://github.com/bacinger/f1-circuits"
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-white/20 underline-offset-2 hover:text-white"
        >
          bacinger/f1-circuits
        </a>{" "}
        (MIT)
      </figcaption>
    </figure>
  );
}
