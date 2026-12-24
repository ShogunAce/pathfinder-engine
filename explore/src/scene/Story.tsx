import { Component, lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { change, money, people } from "../lib/format";
import { HelpLine } from "../projects/Projects";
import type { Dataset, Problem } from "../lib/schema";
import { DATA_URL } from "../lib/site";
import type { Stop } from "./World";
import "./scene.css";

const StoryScene = lazy(() => import("./StoryScene"));
export interface Beat extends Stop { focus: string[]; keep: string[]; help?: string; body: ReactNode }

/** Every number in the story is looked up from the data file, so a refresh can never leave the words behind. */
function beats(data: Dataset): Beat[] {
  const map = data.problems.filter((p) => p.aid), by = (f: (p: Problem) => number) => [...map].sort((a, b) => f(a) - f(b));
  const size = by((p) => -p.people), aid = by((p) => p.aid!.perPerson), speed = by((p) => p.change.perYear);
  const tall = size[0], small = size[size.length - 1], least = aid[0], most = aid[aid.length - 1], fast = speed[0];
  const stuck = [...speed].reverse().find((p) => p.id !== "hiv")!, corner = map.filter((p) => p.aid!.perPerson < 5 && p.change.perYear > -4);
  const years = map.flatMap((p) => [p.aid!.from, p.aid!.to]);
  return [
    { pos: [2.2, 3.4, 12.5], look: [2.3, 2.5, -2], focus: [tall.id, small.id], help: tall.id, keep: ["h"], body: <><h2>Each pillar is a real problem. Taller means more people.</h2><p className="fact"><b>{people(tall.people)}</b> {tall.unit} ({tall.peopleYear}). That is the tallest pillar.</p><p className="fact">{small.name} is almost flat at {people(small.people)} {small.unitShort} ({small.peopleYear}). Small on this map is still huge in real life.</p></> },
    { pos: [2.4, 8.4, 17.5], look: [1.2, 0.6, -0.4], focus: [most.id, least.id], help: least.id, keep: ["a", "ax"], body: <><h2>Farther right means less help arrives.</h2><p className="fact">International aid comes to about <b>{money(most.aid!.perPerson)}</b> a year for each person counted under {most.name}.</p><p className="fact">For each person who is {least.name.toLowerCase()}, it is <b>{money(least.aid!.perPerson)}</b>.</p><p className="fine">Yearly averages for {Math.min(...years)} to {Math.max(...years)}, in {most.aid!.priceYear} US dollars.</p></> },
    { pos: [-10.5, 8.4, 13.5], look: [2, 0.7, 0.4], focus: [fast.id, stuck.id], help: stuck.id, keep: ["cz"], body: <><h2>Farther back means slower progress.</h2><p className="fact"><b>{fast.name}</b> stands at the front: {change(fast).toLowerCase()} ({fast.change.from} to {fast.change.to}).</p><p className="fact"><b>{stuck.name}</b> stands at the back: {change(stuck).toLowerCase()} ({stuck.change.from} to {stuck.change.to}).</p></> },
    { pos: [-2.4, 5.8, 9], look: [3.4, 2.1, -2.6], focus: corner.map((p) => p.id), keep: ["corner"], body: <><h2>Back right: look here first.</h2><p className="fact">Many people, little aid for each of them, slow progress. Right now that is {corner.map((p) => p.name.toLowerCase()).join(" and ")}.</p><p className="fact">It does not mean they matter most. It means a new pair of hands could count for a lot.</p></> },
  ];
}

function hasWebGL(): boolean {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") ?? c.getContext("webgl")); } catch { return false; }
}
class Guard extends Component<{ fallback: ReactNode; children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? this.props.fallback : this.props.children; }
}

/**
 * The opening of the site. The hero words show at once. The 3D map fades in behind them, and scrolling teaches how to read it.
 * Without 3D support, or if the data does not load, the hero stands alone beside the fallback picture.
 */
export function Story({ hero, end, fallback, wrap = "" }: { hero: ReactNode; end: ReactNode; fallback: ReactNode; wrap?: string }) {
  const steps = useRef<HTMLDivElement>(null), [data, setData] = useState<Dataset | null>(null), [flat, setFlat] = useState(() => !hasWebGL()), [at, setAt] = useState(0), [live, setLive] = useState(true);
  useEffect(() => { if (!flat) fetch(DATA_URL).then((r) => (r.ok ? r.json() : Promise.reject())).then(setData).catch(() => setFlat(true)); }, []);
  const all = useMemo<Beat[]>(() => [{ pos: [-5.4, 2.6, 11.2], look: [1.9, 2.5, -2.4], focus: data?.problems.filter((p) => p.aid).map((p) => p.id) ?? [], keep: [], body: hero }, ...(data && !flat ? beats(data) : [])], [data, flat]);
  useEffect(() => {
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) setAt(Number((e.target as HTMLElement).dataset.i)); }, { rootMargin: "-45% 0px -45% 0px" });
    const off = new IntersectionObserver(([e]) => setLive(e.isIntersecting));
    [...steps.current!.children].forEach((c) => io.observe(c)); off.observe(steps.current!);
    return () => { io.disconnect(); off.disconnect(); };
  }, [all.length]);
  const still = <div className="story-flat">{fallback}</div>;
  return (
    <div className="story">
      <div className="story-sky" aria-hidden="true">
        {flat ? still : data && <Guard fallback={still}><Suspense fallback={null}><StoryScene items={data.problems} beat={all[at] ?? all[0]} live={live} bare={at === 0} /></Suspense></Guard>}
      </div>
      <div className="story-steps" ref={steps}>
        {all.map((b, i) => <section key={i} data-i={i} className={i === at ? "on" : ""}><div className={wrap}><div className="say">{i === 0 ? hero : b.body}{b.help && <HelpLine causeId={b.help} />}{i > 0 && i === all.length - 1 && end}</div></div></section>)}
      </div>
    </div>
  );
}
