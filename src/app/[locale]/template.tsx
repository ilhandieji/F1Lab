import type { ReactNode } from "react";
import { SceneCurtain } from "@/components/motion/scene-curtain";

/** Re-mounts on every navigation between pages, so each page opens like a new shot. */
export default function SceneTemplate({ children }: { children: ReactNode }) {
  return (
    <>
      <SceneCurtain />
      <div className="scene-enter">{children}</div>
    </>
  );
}
