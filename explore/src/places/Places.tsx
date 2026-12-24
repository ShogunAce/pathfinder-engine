import { useMemo, useState, type CSSProperties } from "react";
import { cause } from "../lib/projects";
import { rank, show, standsOut, step, top, useCountry, setCountry, usePlaces } from "../lib/places";
import { THEMES } from "../lib/format";
import type { PlaceMeasure, Places } from "../lib/places-schema";
import "./places.css";

export const hue = (problem: string) => { const t = cause(problem).theme; return t ? THEMES[t].color : "#C9D6E2"; };
const shortUnit = (m: PlaceMeasure, v: number) => (m.unit === "percent" ? `${v}%` : v >= 1e6 ? `${v / 1e6}M` : v >= 1000 ? `${v / 1000}k` : String(v));

/** A map of one measure. The same facts are in the list beside it, so nobody has to read the map. */
export function PlaceMap({ places, m, picked, onPick }: { places: Places; m: PlaceMeasure; picked: string; onPick(id: string): void }) {
  const [over, setOver] = useState("");
  const at = over || picked, v = m.values[at];
  const paths = useMemo(() => places.shapes.map(([id, d], i) => {
    const x = m.values[id];
    return <path key={i} d={d} data-id={id} className={x ? `s${step(m, x[0])}` : "s-none"} />;
  }), [places, m]);
  const idOf = (e: { target: EventTarget }) => { const id = (e.target as Element).getAttribute("data-id") ?? ""; return places.names[id] ? id : ""; };
  const chosen = places.shapes.find(([id]) => id === at);
  return (
    <figure className="pm" style={{ "--hue": hue(m.problem) } as CSSProperties}>
      <figcaption role="status">{at && places.names[at] ? <><b>{places.names[at]}</b> {v ? <>{show(m, v[0])} {m.says} ({v[1]})</> : "No figure since 2019"}</> : "Point at a country, or choose yours below."}</figcaption>
      <svg viewBox="0 0 1000 455" aria-hidden="true" onPointerOver={(e) => setOver(idOf(e))} onPointerLeave={() => setOver("")} onClick={(e) => { const id = idOf(e); if (id) onPick(id); }}>
        {paths}{chosen && <path d={chosen[1]} className="ring" />}
      </svg>
      <ul className="pm-key">{["0", ...m.breaks.map((b) => shortUnit(m, b))].map((b, i) => <li key={b}><i className={`k${i}`} />{i === 0 ? `Under ${shortUnit(m, m.breaks[0])}` : `${b}${i === 4 ? " or more" : "+"}`}</li>)}<li><i className="k-none" />No recent figure</li></ul>
    </figure>
  );
}

export function CountrySelect({ places, value, onChange, label }: { places: Places; value: string; onChange(id: string): void; label: string }) {
  return <label className="cs"><span>{label}</span><select value={places.names[value] ? value : ""} onChange={(e) => onChange(e.target.value)}><option value="">Choose a country</option>{Object.entries(places.names).map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select></label>;
}

/** The country section on a problem page. */
export function WhereItIs({ problem }: { problem: string }) {
  const places = usePlaces(), country = useCountry(), m = places?.measures.find((x) => x.problem === problem);
  if (!places || !m) return null;
  const r = country ? rank(m, country) : null, most = top(m), max = most[0][1][0];
  return (
    <section className="where">
      <h2>{problem === "climate" ? "Where the CO2 comes from" : "Where people live with this"}</h2>
      <div className="where-in">
        <PlaceMap places={places} m={m} picked={country} onPick={setCountry} />
        <div>
          <h3>Highest figures</h3>
          <ol className="most" style={{ "--hue": hue(m.problem) } as CSSProperties}>{most.map(([id, [v, y]]) => <li key={id}><button onClick={() => setCountry(id)}><span>{places.names[id]}</span><b>{show(m, v)}</b><i style={{ "--w": v / max } as CSSProperties} /><small>{y}</small></button></li>)}</ol>
          <CountrySelect places={places} value={country} onChange={setCountry} label="Your country" />
          {country && places.names[country] && <p>{r ? <>Higher than {r.above} of the {r.others} other countries with a figure. </> : "No figure since 2019. "}<a href={`#country/${country}`}>Everything we have on {places.names[country]}</a></p>}
        </div>
      </div>
      <p className="note">Each figure is what {m.says.replace(/^of people/, "share of people")}. {m.note} From {problem === "climate" ? "Our World in Data and the Global Carbon Project" : "Gapminder"}. Borders are from Natural Earth and take no side in disputes. Small islands are in the list.</p>
    </section>
  );
}

/** A strip with one tick for every country, so a figure has something to stand against. */
export function Strip({ m, id }: { m: PlaceMeasure; id: string }) {
  const all = Object.values(m.values).map((x) => x[0]), max = Math.max(...all), at = (v: number) => 4 + Math.sqrt(v / max) * 392;
  return <svg className="strip" viewBox="0 0 400 26" preserveAspectRatio="none" aria-hidden="true" style={{ "--hue": hue(m.problem) } as CSSProperties}>{all.map((v, i) => <line key={i} x1={at(v)} x2={at(v)} y1="8" y2="22" />)}<line className="me" x1={at(m.values[id][0])} x2={at(m.values[id][0])} y1="1" y2="26" /></svg>;
}
export { standsOut };
