import { bigMoney, change, money, people, span, THEMES } from "../lib/format";
import { brief } from "../lib/missions";
import { aidPos, changePos } from "../lib/scales";
import type { Dataset, Problem } from "../lib/schema";
import { moveLink } from "../lib/handoff";
import { SITE } from "../lib/site";
import { Numbers, ThemeTag, Trend } from "../panels/Bits";
import { useEffect, useState } from "react";
import { Footer } from "../panels/Chrome";
import { CopyButton, Go, Rise } from "../panels/Ui";
import { forCause } from "../lib/projects";
import { WhereItIs } from "../places/Places";
import { ProjectsFor } from "../projects/Projects";
import { MissionCard } from "./MissionsPage";

function Place({ p, all, open }: { p: Problem; all: Problem[]; open(id: string): void }) {
  const W = 340, H = 236, pad = 26, x = (q: Problem) => pad + aidPos(q.aid!.perPerson) * (W - 2 * pad), y = (q: Problem) => H - pad - changePos(q.change.perYear) * (H - 2 * pad);
  if (!p.aid) return <p className="flag">No aid category fits this problem, so it stands on a separate shelf beside the map instead of getting a guessed spot.</p>;
  return (
    <figure className="place"><svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Where ${p.name} stands on the map`}>
      <defs><radialGradient id="pc" cx="1" cy="0" r="1"><stop offset="0" stopColor="#4c9dc9" stopOpacity=".42" /><stop offset="1" stopColor="#4c9dc9" stopOpacity="0" /></radialGradient></defs>
      <rect x={pad} y={pad} width={W - 2 * pad} height={H - 2 * pad} className="plate" /><rect x={W * 0.46} y={pad} width={W * 0.54 - pad} height={H * 0.55} fill="url(#pc)" />
      {all.filter((q) => q.aid && q.id !== p.id).map((q) => <circle key={q.id} cx={x(q)} cy={y(q)} r="5" className="other" onClick={() => open(q.id)}><title>{q.name}</title></circle>)}
      <circle cx={x(p)} cy={y(p)} r="10" fill={THEMES[p.theme].color} stroke="#fff" strokeWidth="2" />
      <text x={pad} y={H - 7}>More aid each</text><text x={W - pad} y={H - 7} textAnchor="end">Less aid each</text><text x={pad} y={17}>Slower progress, or rising</text>
    </svg><figcaption>The bright dot is {p.name.toLowerCase().replace("hiv", "HIV")}. The glow marks "Look here first".</figcaption></figure>
  );
}

function AidYears({ p }: { p: Problem }) {
  const ys = p.aid!.byYear, top = Math.max(...ys.map((y) => y.usd)), a = ys[ys.length - 2], b = ys[ys.length - 1], d = (b.usd / a.usd - 1) * 100;
  return (
    <figure className="years">
      <figcaption>{Math.abs(d) < 2 ? `Aid held steady from ${a.year} to ${b.year}.` : `Aid ${d < 0 ? "fell" : "rose"} ${Math.abs(d).toFixed(0)}% from ${a.year} to ${b.year}.`}</figcaption>
      <ol>{ys.map((y) => <li key={y.year}><span>{bigMoney(y.usd)}</span><i style={{ "--h": y.usd / top } as React.CSSProperties} /><b>{y.year}</b></li>)}</ol>
    </figure>
  );
}

/** On phones, the way to help stays in reach. It steps aside while the projects are on screen. */
function HelpBar({ go }: { go(): void }) {
  const [near, setNear] = useState(false);
  useEffect(() => { const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting)); io.observe(document.getElementById("help")!); return () => io.disconnect(); }, []);
  return near ? null : <button className="help-bar" onClick={go}>Help with this now</button>;
}

export function ProblemPage({ p, data, onPick, onCompare }: { p: Problem; data: Dataset; onPick(): void; onCompare(): void }) {
  const b = brief(p.id), list = data.problems, i = list.indexOf(p), prev = list[(i + list.length - 1) % list.length], next = list[(i + 1) % list.length];
  const ways = forCause(p.id).length, toHelp = () => document.getElementById("help")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  const max = p.aid ? Math.max(...p.aid.codes.map((c) => c.yearlyUsd)) : 0;
  return (
    <main tabIndex={-1} className="page problem" style={{ "--theme": THEMES[p.theme].color } as React.CSSProperties}>
      <a className="back" href="#map">Back to the map</a>
      <section className="top">
        <div><ThemeTag theme={p.theme} /><h1>{p.name}</h1><p className="lede">{p.definition}</p>
          <div className="row"><button className="go go-top" onClick={toHelp}>Help with this now</button><a className="quiet" href={moveLink(p.id)}>Get a brief</a><button className="quiet" onClick={onCompare}>Compare</button><CopyButton text={`${SITE}/p/${p.id}/`} done="Link copied">Copy link</CopyButton></div></div>
        <div className="readout"><Numbers p={p} /></div>
      </section>
      {p.yearsMismatch && <p className="flag">The people figure and the aid figure are more than 3 years apart.</p>}
      <section id="help" className="help-now">
        <div className="help-head"><h2>{ways === 1 ? "A project you can join today" : `${["", "", "Two", "Three", "Four", "Five", "Six"][ways] ?? ways} projects you can join today`}</h2><p>Run by other groups and open to newcomers. Pick a card to see the first step.</p></div>
        <ProjectsFor causeId={p.id} max={6} />
        <div className="row"><a className="quiet" href="#projects">See projects for every cause</a><button className="quiet" onClick={onPick}>Post an idea to the wall</button></div>
      </section>
      <section className="pair">
        <Rise><h2>Is it getting better?</h2><p>{change(p)}, from {p.trend.find((t) => t.year === p.change.from)!.share.toFixed(p.sharePct < 2 ? 2 : 1)}% of {p.scope === "world" ? "people worldwide" : p.id === "vaccines" ? "babies" : p.id === "school" ? "children" : "people"} in {p.change.from} to {p.sharePct.toFixed(p.sharePct < 2 ? 2 : 1)}% in {p.change.to}.</p><Trend p={p} /></Rise>
        <Rise><h2>Where it stands</h2><Place p={p} all={list} open={(id) => { location.hash = id; }} /></Rise>
      </section>
      <WhereItIs problem={p.id} />
      {p.aid && <Rise as="section" className="flow"><div><h2>Where the aid goes</h2><p>About {bigMoney(p.aid.yearlyUsd)} a year, or {money(p.aid.perPerson)} for each person affected. {p.aidNote}</p>
        {p.sharedAid.length > 0 && <p className="flag">{p.sharedAid.map((s) => `Code ${s.code}`).join(" and ")} also count under <a href={`#${list.find((q) => q.name === p.sharedAid[0].with)?.id}`}>{p.sharedAid[0].with}</a>. We do not split shared aid by guessing.</p>}
        <ul className="bars">{[...p.aid.codes].sort((a, c) => c.yearlyUsd - a.yearlyUsd).map((c) => <li key={c.code}><span>{c.name}</span><b>{bigMoney(c.yearlyUsd)}</b><i style={{ "--w": c.yearlyUsd / max } as React.CSSProperties} /></li>)}</ul>
        <p className="note">Yearly average for {span(p.aid.from, p.aid.to)}, in {p.aid.priceYear} US dollars.</p></div><AidYears p={p} /></Rise>}
      <section className="pair uneven">
        <Rise><h2>What the numbers miss</h2><ul className="plain">{p.misses.map((m) => <li key={m}>{m}</li>)}<li>Aid leaves out what governments, companies and families spend themselves.</li></ul></Rise>
        <Rise><h2>Questions worth asking</h2><ol className="ask">{b.questions.map((q) => <li key={q}>{q}</li>)}</ol></Rise>
      </section>
      <Rise as="section"><h2>Want to build something?</h2><p>This mission takes about an hour. No project above fits? <a href={moveLink(p.id)}>Get a brief</a> written for you.</p><MissionCard id={p.id} data={data} open /></Rise>
      <section><h2>Where the numbers come from</h2><p>People: {p.formula.charAt(0).toLowerCase() + p.formula.slice(1)}. {p.aid ? `Aid: ${p.aidLabel}.` : ""}</p>
        <ul className="src">{p.sources.map((id) => { const l = data.licenses.find((x) => x.id === id)!; return <li key={id}><a href={l.dataUrl} target="_blank" rel="noreferrer">{l.name}</a><span>{l.publisher}. From {l.originalProducer}. <a href={l.licenseUrl} target="_blank" rel="noreferrer">{l.license}</a></span></li>; })}</ul>
        <p><a href={p.readMore} target="_blank" rel="noreferrer">Read more at Our World in Data</a></p></section>
      <HelpBar go={toHelp} />
      <nav className="turn" aria-label="Other problems"><a href={`#${prev.id}`}><span>Previous</span>{prev.name}</a><a href={`#${next.id}`}><span>Next</span>{next.name}</a></nav>
      <p className="sr" aria-live="polite">{p.name}. {people(p.people)} {p.unit}.</p>
      <Footer />
    </main>
  );
}
