import { Canvas } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Dataset } from "../lib/schema";
import { Labels } from "./Labels";
import { anchors, FLIGHT, World } from "./World";

const LINES: [number, string][] = [[0, "Ten big problems, one map"], [4, "Taller means more people"], [8.5, "Farther right means less aid for each person"], [13, "Farther back means slower progress"], [17, "Back right: look here first"]];

/** 9:16, no controls. Click or press R to play again. Add &t=12 to freeze on one second. */
export default function CapturePage({ data }: { data: Dataset }) {
  const layer = useRef<HTMLDivElement>(null), clock = useRef(0);
  const freeze = new URLSearchParams(location.search).get("t");
  const [line, setLine] = useState(LINES[0][1]);
  const [run, setRun] = useState(0);
  const fixed = useMemo(() => anchors(false), []);
  useEffect(() => {
    const start = performance.now(); let id = 0;
    const tick = () => {
      clock.current = freeze !== null ? Number(freeze) : (performance.now() - start) / 1000;
      setLine(LINES.filter(([t]) => t <= clock.current).pop()?.[1] ?? LINES[0][1]);
      if (clock.current < FLIGHT + 0.5 && freeze === null) id = requestAnimationFrame(tick);
    };
    tick();
    const key = (e: KeyboardEvent) => e.key.toLowerCase() === "r" && setRun((r) => r + 1);
    addEventListener("keydown", key);
    return () => { cancelAnimationFrame(id); removeEventListener("keydown", key); };
  }, [run]);
  return (
    <main className="capture" onClick={() => setRun((r) => r + 1)}>
      <div className="frame">
        <Canvas dpr={[1, 2]} camera={{ fov: 52, near: 0.5, far: 420 }}><World items={data.problems} log={false} theme={null} active={null} layer={layer} fixed={fixed} clock={clock} /></Canvas>
        <Labels layer={layer} items={data.problems} theme={null} active={null} fixed={fixed} />
        <p className="line">{line}</p>
        <p className="credit">Innovators of Tomorrow. Data: World Bank, OECD.</p>
      </div>
    </main>
  );
}
