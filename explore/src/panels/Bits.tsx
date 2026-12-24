import { useState } from "react";
import { change, money, people, span, THEMES } from "../lib/format";
import type { Problem, Theme } from "../lib/schema";

export const ThemeTag = ({ theme }: { theme: Theme }) => <span className="tag"><i style={{ background: THEMES[theme].color }} />{THEMES[theme].label}</span>;

export function Numbers({ p }: { p: Problem }) {
  return (
    <dl className="numbers">
      <div><dt>People affected</dt><dd>{people(p.people)}</dd><p>{p.unit}, {p.peopleYear}{p.scope === "world" ? ", whole world" : ", low and middle income countries"}</p></div>
      <div><dt>International aid for each of them</dt>
        {p.aid ? <><dd>{money(p.aid.perPerson)} <small>a year</small></dd><p>Average for {span(p.aid.from, p.aid.to)}, in {p.aid.priceYear} US dollars</p></>
          : <><dd className="none">No matching figure</dd><p>No aid category fits this problem, so we do not guess.</p></>}</div>
      <div><dt>Speed of change</dt><dd>{change(p)}</dd><p>Change in the share affected, {span(p.change.from, p.change.to)}</p></div>
    </dl>
  );
}

export function Trend({ p }: { p: Problem }) {
  const [i, setI] = useState(p.trend.length - 1);
  const W = 340, H = 130, L = 34, R = 14, T = 14, B = 22;
  const top = Math.max(...p.trend.map((t) => t.share)) * 1.15;
  const y0 = p.trend[0].year, y1 = p.trend[p.trend.length - 1].year;
  const x = (y: number) => L + ((y - y0) / (y1 - y0)) * (W - L - R), y = (v: number) => T + (1 - v / top) * (H - T - B);
  const digits = top < 2 ? 2 : 1, at = p.trend[i];
  const move = (cx: number, box: DOMRect) => {
    const yr = y0 + ((((cx - box.left) / box.width) * W - L) / (W - L - R)) * (y1 - y0);
    setI(p.trend.reduce((b, t, k) => (Math.abs(t.year - yr) < Math.abs(p.trend[b].year - yr) ? k : b), 0));
  };
  return (
    <figure className="trend">
      <figcaption>Share affected: <b>{at.share.toFixed(digits)}%</b> in {at.year}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} tabIndex={0} role="img" aria-label={`Share affected from ${p.trend[0].share.toFixed(digits)}% in ${y0} to ${p.trend[p.trend.length - 1].share.toFixed(digits)}% in ${y1}. Use left and right arrow keys to read each year.`}
        onPointerMove={(e) => move(e.clientX, e.currentTarget.getBoundingClientRect())} onPointerLeave={() => setI(p.trend.length - 1)}
        onKeyDown={(e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { e.preventDefault(); setI((k) => Math.min(p.trend.length - 1, Math.max(0, k + d))); } }}>
        {[0, top / 1.15].map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="grid" /><text x={L - 6} y={y(v) + 4} textAnchor="end">{v === 0 ? "0%" : `${v.toFixed(digits === 2 ? 1 : 0)}%`}</text></g>)}
        <text x={L} y={H - 5}>{y0}</text><text x={W - R} y={H - 5} textAnchor="end">{y1}</text>
        <line x1={x(at.year)} x2={x(at.year)} y1={T} y2={H - B} className="cross" />
        <polyline points={p.trend.map((t) => `${x(t.year)},${y(t.share)}`).join(" ")} fill="none" stroke={THEMES[p.theme].color} strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx={x(at.year)} cy={y(at.share)} r="5" fill={THEMES[p.theme].color} stroke="#0b1320" strokeWidth="2" />
      </svg>
    </figure>
  );
}
