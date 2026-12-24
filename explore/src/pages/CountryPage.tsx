import { useState } from "react";
import { rank, setCountry, show, standsOut, useCountry, usePlaces } from "../lib/places";
import { cause } from "../lib/projects";
import { HOST } from "../lib/site";
import { Footer } from "../panels/Chrome";
import { CopyButton } from "../panels/Ui";
import { CountrySelect, PlaceMap, Strip, WhereItIs } from "../places/Places";
import { ProjectsFor } from "../projects/Projects";

export function CountryPage({ linked }: { linked: string }) {
  const places = usePlaces(), saved = useCountry(), [problem, setProblem] = useState("water");
  if (places === null) return <main tabIndex={-1} className="page narrow"><h1>The country figures did not load</h1><p className="lede">Check your connection, then open this page again.</p><Footer /></main>;
  if (!places) return <main tabIndex={-1} className="page"><h1>Start where you live</h1><p className="lede" role="status">Loading country figures.</p></main>;
  const id = places.names[linked] ? linked : places.names[saved] ? saved : "", name = places.names[id], rows = id ? standsOut(places, id) : [];
  const pick = (c: string) => { setCountry(c); location.hash = c ? `country/${c}` : "country"; };
  const m = places.measures.find((x) => x.problem === problem)!, first = rows[0], missing = places.measures.length - rows.length;
  return (
    <main tabIndex={-1} className="page">
      <h1>{name ?? "Start where you live"}</h1>
      <p className="lede">{first ? <>{first.r.above >= first.r.others * 0.5 ? <>Out of {rows.length} figures, {name} stands out most for {cause(first.m.problem).label}: higher than {first.r.above} of {first.r.others} other countries.</> : <>On all {rows.length} figures we have, {name} is in the lower half of countries. People there can still help anywhere.</>} That is a place in line, not a judgment on what matters most.</> : "Choose your country to see how it compares, then join a project."}</p>
      <CountrySelect places={places} value={id} onChange={pick} label="Your country" />
      {id && <>
        <ul className="facts" style={{ marginTop: "2.4rem" }}>{rows.map(({ m: x, r, value: [v, y] }) => (
          <li key={x.id}><b>{show(x, v)}</b><p>{x.says}<small>{y}. Higher than {r.above} of {r.others} others.</small></p><div className="strip-cell"><Strip m={x} id={id} /></div><p className="act"><a href={`#${x.problem}`}>Help with {cause(x.problem).label}</a></p></li>))}</ul>
        <p className="note">Each thin line is one country, from lowest to highest. The thick one is {name}.{missing > 0 && ` ${missing} of our ${places.measures.length} figures are missing for ${name} because nothing has been published since 2019.`}</p>
        {first && <section><h2>Projects about {cause(first.m.problem).label}</h2><ProjectsFor causeId={first.m.problem} max={4} from={id} /></section>}
        <div className="row"><CopyButton text={`${HOST}/explore/#country/${id}`} done="Link copied">Copy link to {name}</CopyButton><a className="quiet" href="#projects">See every project</a></div>
      </>}
      <section><h2>See the whole world</h2>
        <div className="chips" role="group" aria-label="Choose a figure">{places.measures.map((x) => <button key={x.id} aria-pressed={x.problem === problem} onClick={() => setProblem(x.problem)}>{x.name}</button>)}</div>
        <PlaceMap places={places} m={m} picked={id} onPick={pick} />
        <p className="note">{m.note} {rank(m, id) || !id ? "" : `${name} has no recent figure here.`} Sources: Gapminder, and Our World in Data for CO2. Borders are from Natural Earth and take no side in disputes.</p>
      </section>
      <Footer />
    </main>
  );
}

export function ClimatePage() {
  const places = usePlaces(), w = places?.world.co2_per_capita, W = 640, H = 220, last = w?.[w.length - 1], first = w?.[0];
  const x = (y: number) => 34 + ((y - first![0]) / (last![0] - first![0])) * (W - 60), y = (v: number) => 14 + (1 - v / 6) * (H - 44);
  return (
    <main tabIndex={-1} className="page">
      <h1>Climate</h1>
      <p className="lede">Climate is not on the 3D map, because no honest count of people affected exists. Here is what we can show: the CO2 each person's country puts in the air.</p>
      {w && <figure className="co2"><figcaption>World average: <b>{last![1].toFixed(1)} tonnes</b> of CO2 for each person in {last![0]}. It was {first![1].toFixed(1)} in {first![0]}.</figcaption>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`World CO2 for each person, ${first![1].toFixed(1)} tonnes in ${first![0]} and ${last![1].toFixed(1)} in ${last![0]}`}>{[0, 2, 4, 6].map((v) => <g key={v}><line x1="34" x2={W - 26} y1={y(v)} y2={y(v)} /><text x="26" y={y(v) + 4} textAnchor="end">{v}</text></g>)}<text x="34" y={H - 6}>{first![0]}</text><text x={W - 26} y={H - 6} textAnchor="end">{last![0]}</text><polyline points={w.map(([a, b]) => `${x(a)},${y(b)}`).join(" ")} /></svg></figure>}
      <section><h2>Projects you can join today</h2><ProjectsFor causeId="climate" max={8} /></section>
      <WhereItIs problem="climate" />
      <Footer />
    </main>
  );
}
