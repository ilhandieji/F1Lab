export type NeutralisationKind = "SC" | "VSC" | "RED";

export type NeutralisationPeriod = { kind: NeutralisationKind; fromLap: number; toLap: number };

type ControlMessage = { lap: number | null; category: string | null; flag: string | null; message: string };

/**
 * Safety car, virtual safety car and red-flag periods from race control messages.
 * An open period at the end of the list runs to `lastLap`.
 */
export function neutralisationPeriods(messages: readonly ControlMessage[], lastLap: number): NeutralisationPeriod[] {
  const periods: NeutralisationPeriod[] = [];
  const open = new Map<NeutralisationKind, number>();
  const close = (kind: NeutralisationKind, lap: number) => {
    const from = open.get(kind);
    if (from === undefined) return;
    periods.push({ kind, fromLap: from, toLap: Math.max(from, lap) });
    open.delete(kind);
  };

  for (const m of messages) {
    if (m.lap === null) continue;
    const text = m.message.toUpperCase();
    if (text.includes("VIRTUAL SAFETY CAR DEPLOYED")) open.set("VSC", open.get("VSC") ?? m.lap);
    else if (text.includes("VIRTUAL SAFETY CAR ENDING")) close("VSC", m.lap);
    else if (text.includes("SAFETY CAR DEPLOYED")) open.set("SC", open.get("SC") ?? m.lap);
    else if (text.includes("SAFETY CAR IN THIS LAP")) close("SC", m.lap);

    if (m.flag === "RED") open.set("RED", open.get("RED") ?? m.lap);
    else if (open.has("RED") && (m.flag === "GREEN" || text.includes("RESUME"))) close("RED", m.lap);
  }
  for (const kind of [...open.keys()]) close(kind, lastLap);
  return periods.sort((a, b) => a.fromLap - b.fromLap);
}
