"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";

type CountUpProps = { value: number; durationMs?: number; className?: string };

/** Counts from 0 to `value` once it scrolls into view. Server HTML already shows the final value. */
export function CountUp({ value, durationMs = 1600, className }: CountUpProps) {
  const locale = useLocale();
  const format = (n: number) => new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en-US").format(Math.round(n));
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);

  useEffect(() => {
    const node = ref.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / durationMs);
          setShown(value * (1 - Math.pow(1 - t, 4)));
          if (t < 1) frame = requestAnimationFrame(tick);
        };
        setShown(0);
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value, durationMs]);

  return (
    <span ref={ref} className={`figure ${className ?? ""}`} aria-label={format(value)}>
      <span aria-hidden="true">{format(shown)}</span>
    </span>
  );
}
