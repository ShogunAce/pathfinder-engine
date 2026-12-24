import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildPlaces, MIN_YEAR } from "../scripts/build-places";
import { rank, show, standsOut, step } from "../src/lib/places";
import { canJoin, CAUSES, forCause, PROJECTS } from "../src/lib/projects";

const read = (p: string) => readFileSync(p, "utf8"), json = (p: string) => JSON.parse(read(p));
const input = { txt: read("data/raw/places.txt"), shapes: read("data/raw/shapes.txt"), measures: json("data/measures.json"), licenses: json("data/sources.json"), tbWorld: 10.56e6 };
const places = buildPlaces(input);
describe("country figures", () => {
  it("copies published values exactly, and inverts only the ones marked", () => {
    const line = (id: string, c: string) => input.txt.split("\n").find((l) => l.startsWith(`${id}|${c}|`))!.split("|");
    for (const m of places.measures) for (const c of ["KEN", "IND", "NGA"]) {
      const l = line(m.id, c); if (+l[2] < MIN_YEAR) continue;
      expect(m.values[c][1], m.name).toBe(+l[2]); expect(m.values[c][0], m.name).toBeCloseTo(m.invert ? 100 - +l[3] : +l[3], m.unit === "count" ? -4 : 1);
    }
  });
  it("shows nothing older than the cutoff and names every country", () => { for (const m of places.measures) for (const [c, [, y]] of Object.entries(m.values)) { expect(y).toBeGreaterThanOrEqual(MIN_YEAR); expect(places.names[c]).toBeTruthy(); } });
  it("adds up to the world figure on the map", () => expect(Math.abs(places.tbDiffPct)).toBeLessThan(1));
  it("stops without a cleared license", () => {
    expect(() => buildPlaces({ ...input, licenses: input.licenses.filter((l: { id: string }) => l.id !== "GAP.SG") })).toThrow(/License gate/);
    expect(() => buildPlaces({ ...input, licenses: input.licenses.map((l: { id: string }) => (l.id === "OWID.CO2" ? { ...l, commercialUse: "unclear" } : l)) })).toThrow(/License gate/);
  });
  it("stops when the totals stop matching", () => expect(() => buildPlaces({ ...input, tbWorld: 20e6 })).toThrow(/Cross-check/));
  it("ranks and formats plainly", () => {
    const m = places.measures.find((x) => x.problem === "water")!;
    expect(rank(m, "COD")!.above).toBe(rank(m, "COD")!.others); expect(rank(m, "ZZZ")).toBeNull();
    expect(show({ unit: "percent" }, 0.04)).toBe("Under 0.1%"); expect(show({ unit: "count" }, 9071000)).toBe("9.1 million"); expect(step(m, 0)).toBe(0); expect(step(m, 99)).toBe(4);
    const s = standsOut(places, "KEN").map((x) => x.r.above / x.r.others); expect(s).toEqual([...s].sort((a, b) => b - a));
  });
  it("leaves no cause empty for someone outside the US and UK", () => { for (const c of CAUSES) expect(canJoin(forCause(c.id), "KEN").length, c.id).toBeGreaterThan(0); expect(canJoin(PROJECTS, "")).toHaveLength(PROJECTS.length); });
});
