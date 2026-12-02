"use client";

import { useLayoutEffect, useRef, type ElementType, type ReactNode } from "react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(SplitText);

type TitleRevealProps = {
  as?: ElementType;
  children: ReactNode;
  className?: string;
  delay?: number;
};

/**
 * Title-sequence reveal: words rise out of a mask one after another.
 * Splits by words only, so Persian letters stay joined. Static under reduced motion.
 */
export function TitleReveal({ as: Tag = "h1", children, className, delay = 0.15 }: TitleRevealProps) {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const split = SplitText.create(node, { type: "words", mask: "words", wordsClass: "inline-block" });
    const tween = gsap.from(split.words, {
      yPercent: 110,
      opacity: 0,
      duration: 1.1,
      ease: "expo.out",
      stagger: 0.07,
      delay,
    });
    return () => {
      tween.kill();
      split.revert();
    };
  }, [delay]);

  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
}
