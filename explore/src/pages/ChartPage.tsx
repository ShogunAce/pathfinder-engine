import { useEffect, useRef, useState } from "react";
import { aidShort, change, money, people, span, THEMES } from "../lib/format";
import { AID, aidPos, CHANGE, changePos } from "../lib/scales";
import type { Dataset, Problem } from "../lib/schema";
import { ThemeTag } from "../panels/Bits";
import { Footer } from "../panels/Chrome";

type Box = { x: number; y: number; w: number; h: number };
const hit = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

function Bubbles({ items, onOpen }: { items: Problem[]; onOpen(id: string): void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(900);
  const [tip, setTip] = useState<Problem | null>(null);
  useEffect(() => { const ro = new ResizeObserver(([e]) => setW(Math.max(280, e.contentRect.width))); ro.observe(ref.current!); return () => ro.disconnect(); }, []);
  const small = W < 600, H = small ? 560 : 540, L = small ? 44 : 64, R = small ? 26 : 56, T = 34, B = 52, fs = small ? 12 : 14;
  const x = (v: number) => L + aidPos(v) * (W - L - R), y = (c: number) => H - B - changePos(c) * (H - T - B);
  const r = (n: number) => Math.sqrt(n / 3.1e9) * (small ? 40 : 66);
  const marks = items.map((p) => ({ p, cx: x(p.aid!.perPerson), cy: y(p.change.perYear), r: Math.max(4, r(p.people)) })).sort((a, b) => a.cx - b.cx);
  const taken: Box[] = marks.map((m) => ({ x: m.cx - Math.min(m.r, 14), y: m.cy - Math.min(m.r, 14), w: 2 * Math.min(m.r, 14), h: 2 * Math.min(m.r, 14) }));
  const labels = marks.map((m, i) => {
    const w = m.p.short.length * fs * 0.56 + 6, h = fs + 4, g = 5;
    const far = [18, 32, 46].flatMap((k) => [{ x: m.cx - w / 2, y: m.cy - m.r - k - h, w, h }, { x: m.cx - w / 2, y: m.cy + m.r + k, w, h }, { x: m.cx + m.r, y: m.cy + m.r + k, w, h }, { x: m.cx - m.r - w, y: m.cy + m.r + k, w, h }]);
    const options: Box[] = [
      ...(m.r > w / 2 ? [{ x: m.cx - w / 2, y: m.cy - h / 2, w, h }] : []),
      { x: m.cx + m.r + g, y: m.cy - h / 2, w, h }, { x: m.cx - m.r - g - w, y: m.cy - h / 2, w, h },
      { x: m.cx - w / 2, y: m.cy - m.r - g - h, w, h }, { x: m.cx - w / 2, y: m.cy + m.r + g, w, h },
      { x: m.cx + m.r, y: m.cy - m.r - h, w, h }, { x: m.cx + m.r, y: m.cy + m.r, w, h }, ...far,
    ];
    const ok = options.find((o) => o.x > L && o.x + o.w < W - 2 && o.y > 2 && !taken.some((t, k) => k !== i && hit(o, t))) ?? options[options.length - far.length - 6];
    taken.push(ok);
    return { ...m, box: ok };
  });
  return (
    <div className="bubbles" ref={ref}>
      <svg width={W} height={H} role="group" aria-label="Bubble chart. The table below has the same numbers.">
        <defs><radialGradient id="corner" cx="1" cy="0" r="1"><stop offset="0" stopColor="#4c9dc9" stopOpacity=".34" /><stop offset="1" stopColor="#4c9dc9" stopOpacity="0" /></radialGradient></defs>
        <rect x={L + (W - L - R) * 0.45} y={T} width={(W - L - R) * 0.55} height={(H - T - B) * 0.6} fill="url(#corner)" />
        <text x={W - R - 6} y={T - 12} textAnchor="end" className="corner">Look here first</text>
        {AID.ticks.map((t) => <g key={t}><line x1={x(t)} x2={x(t)} y1={T} y2={H - B} className="grid" /><text x={x(t)} y={H - B + 18} textAnchor="middle">${t}</text></g>)}
        {CHANGE.ticks.map((t) => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className={t === 0 ? "zero" : "grid"} /><text x={L - 8} y={y(t) + 4} textAnchor="end">{t === 0 ? "0%" : `${t}%`}</text></g>)}
        <text x={L} y={T - 12}>{small ? "Yearly change in share" : "Yearly change in the share affected (up is slower or rising)"}</text>
        <text x={W - R} y={H - 10} textAnchor="end">{small ? "Yearly aid per person (right is less)" : "International aid per affected person a year (right is less)"}</text>
        {[...labels].sort((a, b) => b.r - a.r).map((m) => (
          <g key={m.p.id} role="button" tabIndex={0} aria-label={`${m.p.name}: ${people(m.p.people)}, ${aidShort(m.p)}, ${change(m.p)}`} className="bubble"
            onClick={() => onOpen(m.p.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(m.p.id); } }}
            onPointerEnter={() => setTip(m.p)} onPointerLeave={() => setTip(null)} onFocus={() => setTip(m.p)} onBlur={() => setTip(null)}>
            <circle cx={m.cx} cy={m.cy} r={Math.max(m.r, 16)} fill="transparent" />
            <circle cx={m.cx} cy={m.cy} r={m.r} fill={THEMES[m.p.theme].color} fillOpacity={m.r > 30 ? 0.42 : 0.9} stroke={THEMES[m.p.theme].color} strokeWidth="2" className="dot" />
            <text x={m.box.x + 3} y={m.box.y + fs} style={{ fontSize: fs }} className="name">{m.p.short}</text>
          </g>
        ))}
      </svg>
      <p className="tip" aria-live="polite">{tip ? <><b>{tip.name}.</b> {people(tip.people)} {tip.unitShort}. Aid {aidShort(tip)}. {change(tip)}.</> : "Point at a bubble to read it. Bigger bubbles mean more people."}</p>
    </div>
  );
}

export function ProblemTable({ items, onOpen }: { items: Problem[]; onOpen(id: string): void }) {
  return (
    <table className="stack">
      <thead><tr><th>Problem</th><th>People affected</th><th>International aid per affected person a year</th><th>Yearly change in share</th></tr></thead>
      <tbody>{items.map((p) => (
        <tr key={p.id}>
          <td data-l="Problem"><button className="link" onClick={() => onOpen(p.id)}>{p.name}</button><ThemeTag theme={p.theme} /></td>
          <td data-l="People"><b>{people(p.people)}</b><span>{p.unit}, {p.peopleYear}{p.scope === "world" ? ", whole world" : ""}</span></td>
          <td data-l="Aid each"><b>{p.aid ? money(p.aid.perPerson) : "No match"}</b><span>{p.aid ? `average ${span(p.aid.from, p.aid.to)}` : "no aid category fits"}</span></td>
          <td data-l="Change"><b>{change(p)}</b><span>{span(p.change.from, p.change.to)}</span></td>
        </tr>))}</tbody>
    </table>
  );
}

export function ChartPage({ data, onOpen, noWebgl }: { data: Dataset; onOpen(id: string): void; noWebgl?: boolean }) {
  return (
    <main tabIndex={-1} className="page">
      <h1>The numbers, side by side</h1>
      {noWebgl && <p className="flag">This device cannot show the 3D map, so here is the flat version with the same numbers.</p>}
      <p className="lede">Bubbles near the top right get little aid for each person and improve slowly. Position shows where things stand. It does not say which suffering matters most.</p>
      <Bubbles items={data.problems.filter((p) => p.aid)} onOpen={onOpen} />
      <h2>All the numbers</h2>
      <ProblemTable items={data.problems} onOpen={onOpen} />
      <p className="note">Aid is in {data.problems.find((p) => p.aid)!.aid!.priceYear} US dollars. It leaves out what governments, companies and families spend themselves. Left out of the map: {data.rejected.map((r) => r.name.toLowerCase()).join(" and ")}. <a href="#sources">See why</a>.</p>
      <Footer />
    </main>
  );
}
