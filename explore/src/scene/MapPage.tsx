import { Canvas } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import { THEMES } from "../lib/format";
import { track } from "../lib/track";
import { ProblemPanel } from "../panels/ProblemPanel";
import type { Dataset, Theme } from "../lib/schema";
import { Labels } from "./Labels";
import { anchors, World } from "./World";

export default function MapPage({ data, onPick, onCompare }: { data: Dataset; onPick(id: string): void; onCompare(id: string): void }) {
  const [open, setOpen] = useState<string | null>(null), problem = data.problems.find((p) => p.id === open);
  const onOpen = (id: string) => { setOpen(id); track("pillar_opened", id); };
  const layer = useRef<HTMLDivElement>(null);
  const [log, setLog] = useState(false);
  const [theme, setTheme] = useState<Theme | null>(null);
  const [resetKey, setReset] = useState(0);
  const [help, setHelp] = useState(() => innerWidth >= 1200 && innerHeight >= 640);
  const fixed = useMemo(() => anchors(log), [log]);
  const wide = innerWidth >= 1200, guide = help && !(open && innerWidth >= 900);
  const themes = [...new Set(data.problems.map((p) => p.theme))];
  return (
    <main tabIndex={-1} className={`map ${open ? "with-panel" : ""}`}>
      <div className="stage">
        <Canvas frameloop="demand" dpr={[1, 1.75]} camera={{ fov: 40, near: 0.5, far: 420 }} gl={{ antialias: true, powerPreference: "high-performance" }} aria-hidden="true">
          <World items={data.problems} log={log} theme={theme} active={open} layer={layer} fixed={fixed} onOpen={onOpen} resetKey={resetKey} shift={guide && wide ? 10 * parseFloat(getComputedStyle(document.documentElement).fontSize) : 0} />
        </Canvas>
        <Labels layer={layer} items={data.problems} theme={theme} active={open} fixed={fixed} onOpen={onOpen} />
      </div>
      <section className="read">
        <h1>Which one will you work on?</h1>
        <button className="textlink" aria-expanded={guide} onClick={() => setHelp(!help)}>{guide ? "Hide the guide" : "How to read this"}</button>
        {guide && <ul>
          <li><b>Taller</b> means more people.</li>
          <li><b>Farther right</b> means less international aid for each person.</li>
          <li><b>Farther back</b> means slower progress, or a rising share.</li>
          <li><b>Back right</b> is where to look first. It does not mean "most important".</li>
        </ul>}
      </section>
      <div className="controls">
        <div className="seg" role="group" aria-label="Pillar height">
          <span>Height</span>
          <button aria-pressed={!log} onClick={() => setLog(false)}>True size</button>
          <button aria-pressed={log} onClick={() => setLog(true)} title="Log scale: each step up means ten times more people">Log scale</button>
        </div>
        <div className="chips" role="group" aria-label="Filter by theme">
          <button aria-pressed={theme === null} onClick={() => setTheme(null)}>All</button>
          {themes.map((t) => <button key={t} aria-pressed={theme === t} onClick={() => setTheme(theme === t ? null : t)}><i style={{ background: THEMES[t].color }} />{THEMES[t].label}</button>)}
        </div>
        <button onClick={() => setReset((k) => k + 1)}>Reset view</button>
      </div>
      {problem && <ProblemPanel key={problem.id} p={problem} onClose={() => setOpen(null)} onPick={() => onPick(problem.id)} onCompare={() => onCompare(problem.id)} />}
    </main>
  );
}
