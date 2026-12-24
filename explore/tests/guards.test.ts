import { describe, expect, it } from "vitest";
import { bigJumps, checkLicense } from "../scripts/guards";
const meta = (m: Record<string, string>) => ({ source: [{ concept: [{ variable: [{ metatype: Object.entries(m).map(([id, value]) => ({ id, value })) }] }] }] });
describe("refresh guards", () => {
  it("accepts CC BY 4.0", () => expect(() => checkLicense("X", meta({ License_Type: "CC BY-4.0", Source: "WHO" }))).not.toThrow());
  it("stops on a changed license", () => expect(() => checkLicense("X", meta({ License_Type: "CC BY-NC-4.0" }))).toThrow(/now says/));
  it("stops on a missing license", () => expect(() => checkLicense("X", meta({ Source: "WHO" }))).toThrow(/no license/));
  it("stops on the kind of hidden note that clean cooking has", () => expect(() => checkLicense("X", meta({ License_Type: "CC BY-4.0", Source: "License: Creative Commons Attribution\u2014NonCommercial 3.0 IGO (CC BY-NC 3.0 IGO)" }))).toThrow(/non-commercial note/));
  it("flags big jumps only", () => {
    const b = [{ name: "A", people: 100, aid: { perPerson: 10 } }];
    expect(bigJumps(b, [{ name: "A", people: 110, aid: { perPerson: 9 } }])).toEqual([]);
    expect(bigJumps(b, [{ name: "A", people: 200, aid: { perPerson: 9 } }])).toHaveLength(1);
    expect(bigJumps(b, [])).toEqual(["A is gone"]);
  });
});
