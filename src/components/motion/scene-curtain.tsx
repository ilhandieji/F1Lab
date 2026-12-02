/** Letterbox bars that open when a page mounts, like a cut to a new shot. Pure CSS, skipped under reduced motion. */
export function SceneCurtain() {
  return (
    <div aria-hidden="true" className="scene-curtain pointer-events-none fixed inset-0 z-[60]">
      <span className="scene-curtain-bar top-0 origin-top" />
      <span className="scene-curtain-bar bottom-0 origin-bottom" />
    </div>
  );
}
