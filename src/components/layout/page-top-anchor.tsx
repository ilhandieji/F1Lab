/**
 * Next.js scrolls a newly rendered page segment into view when its first box is off screen.
 * On profile and season pages the layout draws a tall hero above the page segment, so that
 * would land the visitor half way down. This fixed, invisible box at the start of the segment
 * keeps its top inside the viewport; <ScrollToTop> already resets the window on navigation.
 */
export function PageTopAnchor() {
  return <span aria-hidden="true" className="pointer-events-none fixed start-0 top-0 h-px w-px opacity-0" />;
}
