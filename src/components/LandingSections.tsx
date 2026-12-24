import React, { useEffect, useState } from "react";
import { DATA_URL } from "../../explore/src/lib/site";
import { change, money, people, THEMES } from "../../explore/src/lib/format";
import { forCause } from "../../explore/src/lib/projects";
import type { Problem } from "../../explore/src/lib/schema";
import { PLATFORMS } from "../data/platforms.ts";
import portrait from "../assets/images/changemaker.webp";

/** All ten problems as one readable list. The same numbers as the map, sorted by people. */
export const ProblemIndex: React.FC = () => {
  const [items, setItems] = useState<Problem[]>([]);
  useEffect(() => {
    let on = true;
    fetch(DATA_URL).then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => on && setItems([...d.problems].sort((a: Problem, b: Problem) => b.people - a.people))).catch(() => {});
    return () => { on = false; };
  }, []);
  if (!items.length) return null;
  const top = items[0].people, aid = items.find((p) => p.aid)!.aid!;
  return (
    <section id="problems" className="wrap band">
      <div className="band-head">
        <h2>Ten problems you can start on today</h2>
        <p>Choose one to see what is known about it, what the numbers miss, and where you could begin.</p>
      </div>
      <ul className="index">
        {items.map((p) => (
          <li key={p.id}>
            <a href={`/explore/#${p.id}`} style={{ "--c": THEMES[p.theme].color, "--w": p.people / top } as React.CSSProperties}>
              <b>{p.name}</b>
              <span className="index-people"><i aria-hidden="true" /><span><strong>{people(p.people)}</strong> {p.unitShort}, {p.peopleYear}</span></span>
              <span className="index-aid">{p.aid ? <><strong>{money(p.aid.perPerson)}</strong> aid each a year</> : "No matching aid figure"}</span>
              <span className="index-change">{change(p)}<em>{forCause(p.id).length === 1 ? "1 project" : `${forCause(p.id).length} projects`} to join</em></span>
            </a>
          </li>
        ))}
      </ul>
      <p className="band-note">Aid is international aid only: a yearly average for {aid.from} to {aid.to}, in {aid.priceYear} US dollars. Data from the World Bank and the OECD. <a href="/explore/#sources">Sources and formulas</a></p>
    </section>
  );
};

const PARTS = [
  ["The problem, made clear", "Your sentence, broken into the smaller problems inside it."],
  ["Who is already on it", "The groups doing the work, so you join a field instead of starting alone."],
  ["Where a newcomer fits", "The gaps that do not need a degree or a title."],
  ["Ways in", "Projects and groups matched to your problem, each with a link and a first step."],
  ["Your first move", "One thing to do now, with how long it should take."],
  ["A partner to think with", "An AI assistant that has read your brief and helps you plan from there."],
];

export const BriefParts: React.FC<{ onGetStarted: () => void }> = ({ onGetStarted }) => (
  <section id="what" className="wrap band split">
    <div className="split-lead">
      <h2>Write one sentence. Get a brief you can act on.</h2>
      <p>Say it in your own words, messy is fine. The brief ends with something you can do now.</p>
      <button onClick={onGetStarted} className="btn btn-primary btn-lg">
        <span>Write my problem</span>
        <span className="pip"><svg viewBox="0 0 24 24"><path d="M6 18 18 6M9 6h9v9" /></svg></span>
      </button>
    </div>
    <dl className="parts">
      {PARTS.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}
    </dl>
  </section>
);

export const WhoFor: React.FC = () => (
  <section id="who" className="who">
    <img src={portrait} alt="A student building electronics at a workbench" loading="lazy" />
    <div className="who-copy">
      <h2>You already care. This is where you begin.</h2>
      <p>For students, engineers, designers, scientists and quiet worriers. For anyone who reads the news, feels the weight of it, and wants somewhere to put that energy.</p>
      <p>Being a Pathfinder is not a credential. It is a first contribution, then another.</p>
    </div>
  </section>
);

const WAYS: { name: string; does: string; match: string[] }[] = [
  { name: "Citizen science", does: "Count, measure and classify, so researchers have data they could not collect alone.", match: ["citizen-science"] },
  { name: "Hack for good", does: "Join a challenge and build something with a team.", match: ["hack-for-good"] },
  { name: "Open-source investigation", does: "Check photos, places and claims using public information.", match: ["osint"] },
  { name: "Volunteering", does: "Give hours or professional skills to a group that needs them.", match: ["volunteering", "skilled-volunteering"] },
  { name: "Mapping for crises", does: "Trace roads and buildings so responders can find people.", match: ["humanitarian-mapping"] },
  { name: "Civic tech and open data", does: "Work with public data and the tools built on it.", match: ["civic-tech", "open-data"] },
];

export const WaysIn: React.FC = () => (
  <section id="pathways" className="wrap band">
    <div className="band-head">
      <h2>Where a first move can take you</h2>
      <p>Pathfinder looks across these places first, then searches the wider web for a better match.</p>
    </div>
    <ul className="ways-in">
      {WAYS.map((w) => (
        <li key={w.name}>
          <h3>{w.name}</h3>
          <p>{w.does}</p>
          <p className="ways-links">{PLATFORMS.filter((p) => w.match.includes(p.category)).map((p) => <a key={p.domain} href={p.homeUrl} target="_blank" rel="noreferrer">{p.name}</a>)}</p>
        </li>
      ))}
    </ul>
  </section>
);
