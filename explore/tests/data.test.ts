import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildDataset, middleIncomeSchoolCode } from "../scripts/build-problems";
import { compactCrs, compactWorldBank, parseCsvLine, readWorldBank } from "../scripts/raw";
import { Dataset } from "../src/lib/schema";
import { aidPos, changePos, heightPos } from "../src/lib/scales";

const read = (p: string) => readFileSync(p, "utf8");
const maps = JSON.parse(read("data/mappings.json")), licenses = JSON.parse(read("data/sources.json"));
const input = { wbTxt: read("data/raw/worldbank.txt"), crsTxt: read("data/raw/oecd-crs.txt"), mappings: maps.problems, rejected: maps.rejected, licenses, ...JSON.parse(read("data/raw/retrieved.json")) };
const built = buildDataset(input), shipped = Dataset.parse(JSON.parse(read("../public/explore/data/problems.json")));

describe("license gate", () => {
  it("fails on a missing record", () => expect(() => buildDataset({ ...input, licenses: licenses.filter((l: { id: string }) => l.id !== "SH.TBS.INCD") })).toThrow(/no license record/));
  it("fails on a non-commercial or unclear record", () => {
    for (const commercialUse of ["no", "unclear"]) expect(() => buildDataset({ ...input, licenses: licenses.map((l: { id: string }) => (l.id === "OECD.CRS" ? { ...l, commercialUse } : l)) })).toThrow(/not cleared/);
  });
  it("keeps rejected sources out of the data", () => { for (const id of ["EG.CFT.ACCS.ZS", "SH.MLR.INCD.P3"]) { expect(input.wbTxt).not.toContain(id); expect(shipped.problems.some((p) => p.sources.includes(id))).toBe(false); } });
});

describe("dataset", () => {
  it("shipped file is exactly what the cache builds", () => expect(shipped).toEqual(JSON.parse(JSON.stringify(built))));
  it("at least 8 problems pass", () => expect(shipped.problems.length).toBeGreaterThanOrEqual(8));
  it("inverts only the access indicators", () => {
    const inv = maps.problems.filter((m: { scale: { invert?: boolean } }) => m.scale.invert).map((m: { id: string }) => m.id).sort();
    expect(inv).toEqual(["electricity", "offline", "sanitation", "vaccines", "water"]);
  });
  it("every pillar fits on the map", () => { for (const p of shipped.problems) { if (p.aid) for (const v of [aidPos(p.aid.perPerson), changePos(p.change.perYear)]) { expect(v).toBeGreaterThan(0); expect(v).toBeLessThan(1); } expect(heightPos(p.people, false)).toBeLessThanOrEqual(1); expect(heightPos(p.people, true)).toBeGreaterThan(0); } });
  it("shared aid codes are declared on both sides", () => {
    for (const a of shipped.problems) for (const b of shipped.problems) if (a.id !== b.id && a.aid && b.aid)
      for (const c of a.aid.codes) if (b.aid.codes.some((x) => x.code === c.code)) expect(a.sharedAid).toContainEqual({ code: c.code, with: b.name });
  });
  it("catches the swapped school labels, and still works if the publisher fixes them", () => {
    expect(middleIncomeSchoolCode(readWorldBank(input.wbTxt))).toBe("XN");
    const fixed = input.wbTxt.replace(/^(SE\.PRM\.UNER(?:\.ZS)?)\|(XN|XP)\|/gm, (_: string, i: string, g: string) => `${i}|${g === "XN" ? "XP" : "XN"}|`);
    expect(middleIncomeSchoolCode(readWorldBank(fixed))).toBe("XP");
  });
  it("cache is the exact text extracted from the publishers on 2026-12-23", () => {
    if (input.retrieved !== "2026-12-23") return;
    const sha = (s: string) => createHash("sha256").update(s).digest("hex");
    expect(sha(input.wbTxt)).toBe("2327f0afeff8e5492d6a20e959daa679674041f5433069b99517d596355a2602");
    expect(sha(input.crsTxt)).toBe("2c1f12624eddc1885d7041c5965a66af6aa289214c46369c8548e0992d81cb3d");
  });
});

describe("publisher response parsing", () => {
  it("reads World Bank JSON and drops missing values", () => expect(compactWorldBank("X", "XO", [{ lastupdated: "d" }, [{ country: { id: "XO" }, date: "2024", value: 1.123456789 }, { country: { id: "XO" }, date: "2025", value: null }]])).toEqual(["X|XO|d|2024:1.1234568"]));
  it("reads quoted CSV cells", () => expect(parseCsvLine('a,"b, c",d')).toEqual(["a", "b, c", "d"]));
  it("stops if the OECD price year changes", () => expect(() => compactCrs("SECTOR,Sector,TIME_PERIOD,OBS_VALUE,BASE_PER,UNIT_MULT\n220,Comms,2025,1,2025,6")).toThrow(/price year/));
});

describe("wording rules", () => {
  const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => /\.(tsx?|css)$/.test(f)).map((f) => `src/${f}`).concat("data/mappings.json", "data/sources.json", "index.html");
  it("never says total spending or neglectedness score, and has no em dashes", () => { for (const f of files) { const t = read(f); expect(t, f).not.toMatch(/total spending|neglectedness/i); expect(t, f).not.toContain("\u2014"); } });
});
