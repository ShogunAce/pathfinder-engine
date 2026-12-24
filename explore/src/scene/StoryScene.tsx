import { Canvas } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Problem } from "../lib/schema";
import { Labels } from "./Labels";
import type { Beat } from "./Story";
import { anchors, World } from "./World";

/** The 3D half of the landing story. Loaded after the words, so the page can be read right away. */
export default function StoryScene({ items, beat, live, bare }: { items: Problem[]; beat: Beat; live: boolean; bare: boolean }) {
  const map = useMemo(() => items.filter((p) => p.aid), [items]), layer = useRef<HTMLDivElement>(null), fixed = useMemo(() => anchors(false).filter((a) => beat.keep.includes(a.kind === "tick" ? a.id[0] : a.id)), [beat]);
  return <>
    <Canvas frameloop={live ? "demand" : "never"} dpr={[1, 1.75]} camera={{ fov: 40, near: 0.5, far: 420 }}>
      <World items={map} log={false} theme={null} active={null} layer={layer} fixed={fixed} stop={beat} focus={beat.focus} />
    </Canvas>
    <Labels layer={layer} items={map} theme={null} active={null} fixed={fixed} focus={bare ? [] : beat.focus} />
  </>;
}
