import { CountUp } from "@/components/motion/count-up";

export type StatItem = {
  key: string;
  label: string;
  /** Numbers count up when they scroll into view; strings are shown as they are. */
  value: number | string | null;
  prefix?: string;
  emphasis?: boolean;
};

type StatStripProps = { items: StatItem[]; columns?: 4 | 6 | 8; size?: "lg" | "md" };

const COLUMN_CLASS = {
  4: "grid-cols-2 sm:grid-cols-4",
  6: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-6",
  8: "grid-cols-2 sm:grid-cols-4 xl:grid-cols-8",
} as const;

/** A row of large figures separated by hairlines. */
export function StatStrip({ items, columns = 4, size = "lg" }: StatStripProps) {
  return (
    <dl className={`grid gap-x-6 gap-y-8 ${COLUMN_CLASS[columns]}`}>
      {items.map((item, index) => (
        <div
          key={item.key}
          data-reveal
          style={{ ["--reveal-delay" as string]: `${Math.min(index, 7) * 50}ms` }}
          className="border-t border-line pt-3"
        >
          <dt className="t-kicker">{item.label}</dt>
          <dd
            dir="ltr"
            className={`t-display mt-2 text-start ${size === "lg" ? "text-5xl md:text-6xl" : "text-3xl md:text-4xl"} ${
              item.emphasis ? "text-signal-ink" : "text-fg-1"
            }`}
          >
            {item.value === null ? (
              <span className="text-fg-3">—</span>
            ) : typeof item.value === "number" ? (
              <>
                {item.prefix}
                <CountUp value={item.value} />
              </>
            ) : (
              item.value
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
