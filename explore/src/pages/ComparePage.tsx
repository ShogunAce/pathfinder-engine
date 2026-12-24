import { change, money, people, span, THEMES } from "../lib/format";
import type { Dataset, Problem } from "../lib/schema";
import { ThemeTag } from "../panels/Bits";
import { Footer } from "../panels/Chrome";

export function ComparePage({ data, ids, setIds, onOpen }: { data: Dataset; ids: string[]; setIds(v: string[]): void; onOpen(id: string): void }) {
  const chosen = ids.map((id) => data.problems.find((p) => p.id === id)!).filter(Boolean);
  const toggle = (id: string) => setIds(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  const units = new Set(chosen.map((p) => p.unitShort));
  const max = Math.max(...chosen.map((p) => p.people));
  const row = (label: string, cell: (p: Problem) => React.ReactNode) => <tr><th scope="row">{label}</th>{chosen.map((p) => <td key={p.id}>{cell(p)}</td>)}</tr>;
  return (
    <main tabIndex={-1} className="page">
      <h1>Compare problems</h1>
      <p className="lede">Choose two or three.</p>
      <div className="chips" role="group" aria-label="Problems to compare">{data.problems.map((p) => {
        const on = ids.includes(p.id);
        return <button key={p.id} aria-pressed={on} disabled={!on && ids.length >= 3} onClick={() => toggle(p.id)}><i style={{ background: THEMES[p.theme].color }} />{p.short}</button>;
      })}</div>
      {chosen.length < 2 ? <p className="flag">Choose {chosen.length === 0 ? "two problems" : "one more problem"} to compare.</p> : <>
        {(units.size > 1 || new Set(chosen.map((p) => p.scope)).size > 1) && <p className="flag">These count different things ({[...units].join(", ")}). Do not rank them by size alone.</p>}
        <div className="scroll"><table className="compare" style={{ "--n": chosen.length } as React.CSSProperties}>
          <thead><tr><td />{chosen.map((p) => <th key={p.id} scope="col"><button className="link" onClick={() => onOpen(p.id)}>{p.name}</button><ThemeTag theme={p.theme} /></th>)}</tr></thead>
          <tbody>
            {row("People affected", (p) => <><b>{people(p.people)}</b><div className="meter"><i style={{ width: `${Math.max(0.5, (p.people / max) * 100)}%`, background: THEMES[p.theme].color }} /></div><span>{p.unit}, {p.peopleYear}{p.scope === "world" ? ", whole world" : ""}</span></>)}
            {row("Aid for each person a year", (p) => <><b>{p.aid ? money(p.aid.perPerson) : "No match"}</b><span>{p.aid ? `average ${span(p.aid.from, p.aid.to)}` : "no aid category fits"}</span></>)}
            {row("Speed of change", (p) => <><b>{change(p)}</b><span>{span(p.change.from, p.change.to)}</span></>)}
            {row("Share affected", (p) => <><b>{p.sharePct.toFixed(p.sharePct < 2 ? 2 : 1)}%</b><span>was {p.trend.find((t) => t.year === p.change.from)!.share.toFixed(p.sharePct < 2 ? 2 : 1)}% in {p.change.from}</span></>)}
            {row("What it misses", (p) => <span>{p.misses[0]}</span>)}
          </tbody></table></div>
      </>}
      <Footer />
    </main>
  );
}
