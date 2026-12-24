import { describe, expect, it } from "vitest";
import { projectStatus, readStatus } from "../../server-projects";
import { CAUSES, causeOf, forCause, openOnly, PROJECTS } from "../src/lib/projects";

const reply = (body: unknown, ok = true) => (async () => ({ ok, json: async () => body })) as unknown as typeof fetch;
describe("projects people can join", () => {
  it("has complete, unique, dated records with https links", () => {
    expect(new Set(PROJECTS.map((p) => p.id)).size).toBe(PROJECTS.length);
    for (const p of PROJECTS) {
      expect(p.url, p.id).toMatch(/^https:\/\//); expect(p.source, p.id).toMatch(/^https:\/\//); expect(p.checked, p.id).toMatch(/^\d{4}-\d\d-\d\d$/);
      expect(p.steps.length, p.id).toBe(3); expect(p.problems.length, p.id).toBeGreaterThan(0);
      for (const c of p.problems) expect(CAUSES.some((x) => x.id === c), `${p.id} ${c}`).toBe(true);
      expect(JSON.stringify(p), p.id).not.toContain("\u2014");
    }
  });
  it("gives every problem and cause at least one project", () => { for (const c of CAUSES) expect(forCause(c.id).length, c.id).toBeGreaterThan(0); });
  it("reads what a sentence is about", () => {
    expect(causeOf("Children in my town are out of school")).toBe("school");
    expect(causeOf("I want to help scientists track dolphins")).toBe("ocean");
    expect(causeOf("My street is loud at night")).toBeNull();
  });
  it("reads progress from both services and hides finished projects", async () => {
    expect(await readStatus({ zooniverse: "a/b" }, reply({ projects: [{ state: "live", completeness: 0.4 }] }))).toEqual({ open: true, done: 0.4 });
    expect(await readStatus({ zooniverse: "a/b" }, reply({ projects: [{ state: "finished", completeness: 1 }] }))).toEqual({ open: false, done: 1 });
    expect(await readStatus({ hot: 1 }, reply({ status: "PUBLISHED", percentMapped: 35 }))).toEqual({ open: true, done: 0.35 });
    expect(await readStatus({ hot: 1 }, reply({ status: "ARCHIVED", percentMapped: 35 }))).toEqual({ open: false, done: 0.35 });
    const done = { checked: "2026-12-24", projects: { [PROJECTS[0].id]: { open: false, done: 1 } } };
    expect(openOnly(PROJECTS, done)).toHaveLength(PROJECTS.length - 1); expect(openOnly(PROJECTS, null)).toHaveLength(PROJECTS.length);
  });
  it("says nothing about a project when its service does not answer", async () => {
    expect(await readStatus({ hot: 1 }, reply({}, false))).toBeNull();
    expect(await readStatus({ hot: 1 }, (async () => { throw new Error("down"); }) as unknown as typeof fetch)).toBeNull();
    expect((await projectStatus(reply({}, false))).projects).toEqual({});
  });
});
