import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { limit } from "../../server-limits";
import { moveLink, problemPrompt } from "../src/lib/handoff";
const { problems } = JSON.parse(readFileSync("../public/explore/data/problems.json", "utf8"));

describe("from the map to a brief", () => {
  it("links by id only and builds a short question with a year for every problem", () => {
    for (const p of problems) {
      expect(moveLink(p.id)).toBe(`/app?explore=${p.id}`);
      const t = problemPrompt(p);
      expect(t).toContain(p.name); expect(t).toContain(String(p.peopleYear)); expect(t.length).toBeLessThan(700);
    }
  });
});
describe("AI request limits", () => {
  const run = (perHour: number, perDayTotal: number) => {
    let t = 0; const mw = limit({ perHour, perDayTotal, what: "briefs", now: () => t });
    return { pass: (h: number) => { t += h * 3_600_000; }, hit: (ip: string) => { let code = 200; mw({ ip } as never, { setHeader() {}, status(c: number) { code = c; return this; }, json() {} } as never, () => {}); return code; } };
  };
  it("stops one visitor at the hourly limit, not the next one, and lets them back later", () => {
    const r = run(2, 100);
    expect([r.hit("a"), r.hit("a"), r.hit("a"), r.hit("b")]).toEqual([200, 200, 429, 200]);
    r.pass(1); expect(r.hit("a")).toBe(200);
  });
  it("stops everyone at the daily total, then starts again", () => {
    const r = run(9, 2);
    expect([r.hit("a"), r.hit("b"), r.hit("c")]).toEqual([200, 200, 429]);
    r.pass(24); expect(r.hit("c")).toBe(200);
  });
});
