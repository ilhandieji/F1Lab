import Script from "next/script";

/**
 * Marks the document as motion-capable before first paint. Scroll reveals ([data-reveal]) are CSS
 * scroll-driven animations that only apply under html[data-motion], so without JavaScript, or in a
 * browser without animation-timeline, everything is simply visible.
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
