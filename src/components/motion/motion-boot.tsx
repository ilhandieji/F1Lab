import Script from "next/script";

/**
 * Marks the document as motion-capable before first paint, so [data-reveal] content can start
 * hidden. Without JavaScript nothing is hidden (the CSS only applies under html[data-motion]).
 * The observer itself starts after hydration in <MotionRoot>, so React never sees changed attributes.
 */
const BOOT = `document.documentElement.dataset.motion = "on";`;

export function MotionBoot() {
  return (
    // App Router supports beforeInteractive in the root layout; the lint rule predates it.
    // eslint-disable-next-line @next/next/no-before-interactive-script-outside-document
    <Script id="motion-boot" strategy="beforeInteractive">
      {BOOT}
    </Script>
  );
}
