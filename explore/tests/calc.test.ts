import { describe, expect, it } from "vitest";
import { affectedShare, aidPerPerson, latestAverage, longestGap, peopleAffected, survivingInfants, yearlyChange, yearsMismatch } from "../src/lib/calc";

describe("formulas", () => {
  it("flips access indicators", () => { expect(affectedShare(90, 100, true)).toBeCloseTo(10); expect(affectedShare(90, 100, false)).toBeCloseTo(90); });
  it("handles per 100,000 rates", () => expect(affectedShare(157, 100000, false)).toBeCloseTo(0.157));
  it("turns a share into people", () => expect(peopleAffected(10, 2000)).toBe(200));
  it("counts surviving infants", () => expect(survivingInfants(1000, 20, 50)).toBeCloseTo(19));
  it("averages the latest 3 years", () => expect(latestAverage({ 2021: 99, 2022: 1, 2023: 2, 2024: 3 })).toEqual({ value: 2, from: 2022, to: 2024 }));
  it("refuses to average over a gap", () => expect(() => latestAverage({ 2021: 1, 2022: 1, 2024: 3 })).toThrow("2023"));
  it("divides aid by people", () => { expect(aidPerPerson(1000, 50)).toBe(20); expect(() => aidPerPerson(1, 0)).toThrow(); });
  it("gives a negative change when a share falls", () => { const c = yearlyChange({ 2014: 20, 2024: 10 }); expect(c.value).toBeCloseTo(-6.697, 2); expect(c.from).toBe(2014); });
  it("gives a positive change when a share rises", () => expect(yearlyChange({ 2014: 10, 2024: 20 }).value).toBeCloseTo(7.177, 2));
  it("needs the start year", () => expect(() => yearlyChange({ 2015: 1, 2024: 1 })).toThrow("2014"));
  it("flags years more than 3 apart", () => { expect(yearsMismatch(2021, 2025)).toBe(true); expect(yearsMismatch(2022, 2025)).toBe(false); });
  it("measures gaps", () => { expect(longestGap({ 2010: 1, 2014: 1 })).toBe(3); expect(longestGap({ 2010: 1, 2011: 1 })).toBe(0); });
});
