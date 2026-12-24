import type { RefObject } from "react";
import { aidShort, change, people, THEMES } from "../lib/format";
import type { Problem, Theme } from "../lib/schema";
import type { Anchor } from "./World";

/** Real HTML buttons, so every pillar works with a keyboard and a screen reader and text stays sharp. */
export function Labels({ layer, items, theme, active, fixed, focus = null, onOpen }: { layer: RefObject<HTMLDivElement | null>; items: Problem[]; theme: Theme | null; active: string | null; fixed: Anchor[]; focus?: string[] | null; onOpen?(id: string): void }) {
  return (
    <div className="labels" ref={layer}>
      {fixed.map((a) => <span key={a.id} data-a={a.id} className={`anchor ${a.kind}`} aria-hidden="true">{a.text}</span>)}
      {items.map((p) => {
        const inside = <span className="chip"><b><i style={{ background: THEMES[p.theme].color }} />{p.short}</b><span>{people(p.people)} {p.unitShort}</span></span>;
        const shared = { "data-p": p.id, hidden: (theme !== null && p.theme !== theme) || (focus !== null && !focus.includes(p.id)), className: `label ${active === p.id ? "on" : ""}` };
        return onOpen
          ? <button key={p.id} {...shared} onClick={() => onOpen(p.id)} aria-label={`${p.name}, ${THEMES[p.theme].label}. ${people(p.people)} ${p.unit}. International aid: ${aidShort(p)}. ${change(p)}.`}>{inside}</button>
          : <div key={p.id} {...shared}>{inside}</div>;
      })}
    </div>
  );
}
