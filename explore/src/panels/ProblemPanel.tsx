import { useEffect, useRef } from "react";
import { moveLink } from "../lib/handoff";
import type { Problem } from "../lib/schema";
import { Numbers, ThemeTag } from "./Bits";
import { Go } from "./Ui";

/** Quick look on the map. The full story lives on the problem's own page. */
export function ProblemPanel({ p, onClose, onCompare, onPick }: { p: Problem; onClose(): void; onCompare(): void; onPick(): void }) {
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    head.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", key);
    return () => { removeEventListener("keydown", key); if (back?.isConnected) back.focus({ preventScroll: true }); };
  }, []);
  return (
    <aside className="panel" role="dialog" aria-label={p.name}><div className="core">
      <div className="ptop"><ThemeTag theme={p.theme} /><button className="quiet small" onClick={onClose}>Close</button></div>
      <h2 ref={head} tabIndex={-1}>{p.name}</h2>
      <p>{p.definition}</p>
      <Numbers p={p} />
      <p className="flag">{p.misses[0]}</p>
      <div className="row"><Go href={moveLink(p.id)}>Find my first move</Go></div>
      <div className="row"><a className="quiet" href={`#${p.id}`}>Full page</a><button className="quiet" onClick={onPick}>Post a pick</button><button className="quiet" onClick={onCompare}>Compare</button></div>
    </div></aside>
  );
}
