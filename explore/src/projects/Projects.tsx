import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { setCountry, useCountry } from "../lib/places";
import { canJoin, CAUSES, cause, causeColor, forCause, HOW_SHORT, HOWS, openOnly, PROJECTS, setMark, useLive, useMarks, type How, type Live, type Project } from "../lib/projects";
import { SKOOL_URL } from "../lib/site";
import "./projects.css";

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const longDate = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
const Dot = ({ id }: { id: string }) => { const c = causeColor(id); return <i className={c ? "" : "plain-dot"} style={c ? { background: c } : undefined} aria-hidden="true" />; };

/** How far along a project is, when its own site tells us. */
function Progress({ p, live }: { p: Project; live: Live | null }) {
  const s = live?.projects[p.id]; if (!s) return null;
  return <span className="pj-bar"><i style={{ "--w": Math.max(0.015, s.done) } as CSSProperties} /><span>{Math.round(s.done * 100)}% done so far</span></span>;
}

export function ProjectSheet({ p, live, onClose }: { p: Project; live: Live | null; onClose(): void }) {
  const ref = useRef<HTMLDialogElement>(null), mark = useMarks()[p.id], [went, setWent] = useState(false), [copied, setCopied] = useState(false);
  useEffect(() => { const d = ref.current!; d.showModal(); d.querySelector("h2")!.focus({ preventScroll: true }); document.documentElement.style.overflow = "hidden"; return () => { document.documentElement.style.overflow = ""; }; }, []);
  const status = live?.projects[p.id];
  const post = `I just joined ${p.name} (${p.org}). ${p.action}. You can too: ${p.url}`;
  return createPortal(
    <dialog ref={ref} className="pj-sheet" aria-labelledby="pj-title" onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <div className="pj-in">
        <button className="pj-x" onClick={() => ref.current!.close()} aria-label="Close">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4 4 16" /></svg>
        </button>
        <p className="pj-tags">{p.problems.map((id) => <span key={id}><Dot id={id} />{cap(cause(id).label)}</span>)}</p>
        <h2 id="pj-title" tabIndex={-1}>{p.action}</h2>
        <p className="pj-by"><b>{p.name}</b>, {p.org}</p>
        <p className="pj-helps">{p.helps}</p>
        <Progress p={p} live={live} />
        <h3>How to start</h3>
        <ol>{p.steps.map((s) => <li key={s}>{s}</li>)}</ol>
        <dl>
          <div><dt>Where</dt><dd>{p.where}</dd></div>
          {p.time && <div><dt>Time</dt><dd>{p.time}</dd></div>}
          {p.needs && <div><dt>You need</dt><dd>{p.needs}</dd></div>}
        </dl>
        {p.note && <p className="pj-note">{p.note}</p>}
        {(went || mark === "joined") && <div className="pj-after" role="status">
          {mark === "joined" ? <><p><b>You joined this one.</b> Tell the Innovators of Tomorrow so someone can join with you.</p>
            <div className="pj-row"><button className="pj-quiet" onClick={async () => { try { await navigator.clipboard.writeText(post); setCopied(true); } catch { /* the Skool link still works */ } }}>{copied ? "Copied" : "Copy a post"}</button><a className="pj-quiet" href={SKOOL_URL} target="_blank" rel="noreferrer">Open Skool</a><button className="pj-text" onClick={() => setMark(p.id, null)}>Undo</button></div></>
            : <><p><b>How did it go?</b></p><div className="pj-row"><button className="pj-quiet" onClick={() => setMark(p.id, "joined")}>I joined</button><button className="pj-quiet" onClick={() => setMark(p.id, "saved")}>Later</button></div></>}
        </div>}
        <p className="pj-check">Run by {p.org}, not by us. {status ? `Its site reported it open on ${longDate(live!.checked)}.` : `We last checked it on ${longDate(p.checked)}.`}</p>
      </div>
      <div className="pj-foot">
        <a className="pj-go" href={p.url} target="_blank" rel="noreferrer" onClick={() => setWent(true)}>Go to the project<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18 18 6M9 6h9v9" /></svg></a>
        {mark !== "joined" && <button className="pj-quiet" aria-pressed={mark === "saved"} onClick={() => setMark(p.id, mark ? null : "saved")}>{mark ? "Saved" : "Save for later"}</button>}
      </div>
    </dialog>, document.body);
}

/** Remembers which project is open, so any list or link can use the same sheet. */
export function useSheet(): [(p: Project) => void, ReactNode, Live | null] {
  const [open, setOpen] = useState<Project | null>(null), live = useLive();
  return [setOpen, open && <ProjectSheet key={open.id} p={open} live={live} onClose={() => setOpen(null)} />, live];
}

export function ProjectCard({ p, live, onOpen, big }: { p: Project; live: Live | null; onOpen(p: Project): void; big?: boolean }) {
  const mark = useMarks()[p.id];
  return (
    <li className={`pj-card ${big ? "big" : ""}`}>
      <button onClick={() => onOpen(p)}>
        <span className="pj-tags"><span><Dot id={p.problems[0]} />{cap(cause(p.problems[0]).label)}</span>{mark && <em>{mark === "joined" ? "Joined" : "Saved"}</em>}</span>
        <b>{p.action}</b>
        {big && <span className="pj-helps">{p.helps}</span>}
        <span className="pj-meta">{p.name}<small>{HOW_SHORT[p.how]}{p.time ? `. ${p.time}` : p.where !== "Online" && p.where !== "Worldwide" ? `. ${p.where}` : ""}</small></span>
        <Progress p={p} live={live} />
      </button>
    </li>
  );
}

/** One line that turns a fact into something to do. */
export function HelpLine({ causeId, skip = 0 }: { causeId: string; skip?: number }) {
  const [show, sheet, live] = useSheet(), country = useCountry(), p = canJoin(openOnly(forCause(causeId), live), country)[skip]; if (!p) return null;
  return <><button className="pj-line" onClick={() => show(p)}><span>You can help with {cause(causeId).label}</span><b>{p.action}</b></button>{sheet}</>;
}

/** Cards for one problem, used on problem pages, in the brief and while a brief is being written. */
export function ProjectsFor({ causeId, max = 4, from }: { causeId: string; max?: number; from?: string }) {
  const [show, sheet, live] = useSheet(), saved = useCountry(), country = from ?? saved, list = canJoin(openOnly(forCause(causeId), live), country).slice(0, max);
  if (!list.length) return null;
  return <><ul className="pj-grid">{list.map((p) => <ProjectCard key={p.id} p={p} live={live} onOpen={show} />)}</ul>{sheet}</>;
}

/** The finder: finish a sentence, get projects. */
export function ProjectFinder({ start = "" }: { start?: string }) {
  const [about, setAbout] = useState(start), [how, setHow] = useState<How | "">(""), [mine, setMine] = useState(false), [all, setAll] = useState(false);
  const [show, sheet, live] = useSheet(), country = useCountry(), marks = useMarks(), count = Object.keys(marks).length;
  const open = canJoin(openOnly(PROJECTS, live), country), base = mine ? PROJECTS.filter((p) => marks[p.id]) : about ? forCause(about, open) : mix(open), list = mine ? base : base.filter((p) => !how || p.how === how);
  const seen = all || mine ? list : list.slice(0, innerWidth < 760 ? 5 : 9);
  return (
    <div className="pj">
      <div className="pj-say">
        <p><label htmlFor="pj-about">I want to help with</label> <select id="pj-about" value={about} onChange={(e) => { setAbout(e.target.value); setMine(false); setAll(false); }}>
          <option value="">anything</option>
          <optgroup label="On the map">{CAUSES.filter((c) => c.theme).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</optgroup>
          <optgroup label="More of the planet">{CAUSES.filter((c) => !c.theme).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</optgroup>
        </select> <label htmlFor="pj-how" className="pj-sr">How</label><select id="pj-how" value={how} onChange={(e) => { setHow(e.target.value as How | ""); setMine(false); setAll(false); }}>
          <option value="">any way I can</option>{Object.entries(HOWS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>. <label htmlFor="pj-where">I live in</label> <select id="pj-where" value={country === "USA" || country === "GBR" ? country : country ? "other" : ""} onChange={(e) => { setCountry(e.target.value); setMine(false); }}>
          <option value="">any country</option><option value="USA">the United States</option><option value="GBR">the United Kingdom</option><option value="other">another country</option>
        </select></p>
        <div className="pj-row"><button className="pj-quiet" onClick={() => { const from = list.length && !mine ? list : open; show(from[Math.floor(Math.random() * from.length)]); }}>Pick one for me</button>
          {count > 0 && <button className="pj-quiet" aria-pressed={mine} onClick={() => setMine(!mine)}>My list ({count})</button>}</div>
      </div>
      <p className="pj-sr" role="status">{list.length} projects</p>
      {list.length ? <ul className="pj-grid lead">{seen.map((p, i) => <ProjectCard key={p.id} p={p} live={live} onOpen={show} big={i === 0 && list.length > 2 && !mine} />)}</ul>
        : <div className="pj-none"><p><b>No checked project fits that yet.</b> Try another way of helping, or write your problem and let Pathfinder search the web for you.</p><div className="pj-row"><button className="pj-quiet" onClick={() => setHow("")}>Show every way</button><a className="pj-quiet" href={about && cause(about).theme ? `/app?explore=${about}` : "/app"}>Write my problem</a></div></div>}
      {seen.length < list.length && <button className="pj-quiet pj-more" onClick={() => setAll(true)}>Show all {list.length} projects</button>}
      {sheet}
    </div>
  );
}
/** Mixes causes, so the first cards are not all about one thing. */
function mix(list: Project[]): Project[] {
  const seen = new Set<string>(), a: Project[] = [], b: Project[] = [];
  for (const p of [...list].sort((x, y) => +!!x.only - +!!y.only)) { if (seen.has(p.problems[0])) b.push(p); else { seen.add(p.problems[0]); a.push(p); } }
  return [...a, ...b];
}

/** Projects this person saved or joined. Kept in their browser. */
export function MyProjects() {
  const [show, sheet, live] = useSheet(), marks = useMarks(), list = PROJECTS.filter((p) => marks[p.id]);
  return <section className="brief-projects"><h2>My projects</h2>{list.length ? <><p>This list stays in this browser.</p><ul className="pj-grid">{list.map((p) => <ProjectCard key={p.id} p={p} live={live} onOpen={show} />)}</ul></> : <p>Nothing saved yet. <a href="/explore/#projects">Find a project to join</a></p>}{sheet}</section>;
}
