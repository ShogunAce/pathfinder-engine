import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contactProblem } from "../src/lib/clean";
import { BRIEFS } from "../src/lib/missions";
const ids = JSON.parse(readFileSync("data/mappings.json", "utf8")).problems.map((p: { id: string }) => p.id);
describe("content", () => {
  it("has one mission and three questions for every problem", () => {
    expect(BRIEFS.map((b) => b.id)).toEqual(ids);
    for (const b of BRIEFS) { expect(b.questions).toHaveLength(3); expect(b.mission.steps).toHaveLength(5); }
  });
  it("lists the same problems in the database rules", () => {
    const list = readFileSync("firestore.rules", "utf8").match(/d\.problem in \[(.*?)\]/)![1].match(/'(\w+)'/g)!.map((x) => x.slice(1, -1));
    expect(list).toEqual(ids);
  });
  it("catches contact details but not normal ideas", () => {
    for (const bad of ["mail me a.b@site.org", "see www.site.x", "go to skool.com/x", "call +1 (312) 847-1928", "I am @cool_name"]) expect(contactProblem(bad), bad).toBeTruthy();
    for (const ok of ["Cheap sensors for $4.50 that text 200 villages by 2030.", "Reach 1,500,000 people in 3 years", "Meet at 5 p.m. Then test it."]) expect(contactProblem(ok), ok).toBeNull();
  });
});
