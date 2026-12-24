/** Combines the cached country figures, the measure list and the license records into one checked file. */
import { assertLicensed } from "./build-problems";
import { License } from "../src/lib/schema";
import { Measure, Places } from "../src/lib/places-schema";

export const MIN_YEAR = 2019;
export function buildPlaces(input: { txt: string; shapes: string; measures: unknown; licenses: unknown; tbWorld: number }): Places {
  const licenses = License.array().parse(input.licenses), measures = Measure.array().parse(input.measures);
  let retrieved = "", tb = 0;
  const names: Record<string, string> = {}, raw = new Map<string, [string, number, number][]>(), world: [number, number][] = [];
  for (const l of input.txt.trim().split("\n")) {
    const f = l.split("|");
    if (f[0] === "#retrieved") retrieved = f[1];
    else if (f[0] === "#country") names[f[1]] = f[2];
    else if (f[0] === "#world") world.push([+f[2], +f[3]]);
    else raw.set(f[0], [...(raw.get(f[0]) ?? []), [f[1], +f[2], +f[3]]]);
  }
  assertLicensed(["NE.110M"], licenses, "The world map");
  const out = measures.map((m) => {
    assertLicensed([m.source], licenses, m.name);
    const values: Record<string, [number, number]> = {};
    for (const [c, year, v] of raw.get(m.id) ?? []) {
      if (year < MIN_YEAR || !names[c]) continue;
      if (m.unit === "percent" && (v < 0 || v > 100)) throw new Error(`${m.name}: ${c} is ${v}%`);
      values[c] = [Number((m.invert ? 100 - v : v).toPrecision(4)), year];
    }
    if (Object.keys(values).length < 100) throw new Error(`${m.name}: too few countries`);
    return { ...m, values };
  });
  // Independent check: every country's new TB cases added up should land near the World Bank total used on the map.
  for (const [, y, v] of raw.get("all_forms_of_tb_incidence_estimated") ?? []) if (y >= MIN_YEAR) tb += v;
  const tbDiffPct = (tb / input.tbWorld - 1) * 100;
  if (Math.abs(tbDiffPct) > 5) throw new Error(`Cross-check failed: TB countries add up to ${tb}, the map says ${input.tbWorld}`);
  const used = new Set(out.flatMap((m) => Object.keys(m.values)));
  return Places.parse({
    retrieved, tbDiffPct, measures: out, world: { co2_per_capita: world },
    names: Object.fromEntries(Object.entries(names).filter(([c]) => used.has(c)).sort((a, b) => a[1].localeCompare(b[1]))),
    shapes: input.shapes.trim().split("\n").map((l) => { const i = l.indexOf("|"); return [l.slice(0, i), l.slice(i + 1)]; }),
  });
}
