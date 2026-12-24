/** Combines cached publisher data, mappings and license records into one validated dataset. */
import { affectedShare, aidPerPerson, latestAverage, longestGap, peopleAffected, survivingInfants, yearlyChange, yearsMismatch, type Series } from "../src/lib/calc";
import { Dataset, License, Mapping, Rejected, type Problem } from "../src/lib/schema";
import { CRS_PRICE_YEAR, readCrs, readWorldBank } from "./raw";

type WB = ReturnType<typeof readWorldBank>;

const yearsIn = (...s: Series[]) => Object.keys(s[0]).map(Number).filter((y) => s.every((x) => x[y] !== undefined)).sort((a, b) => a - b);

/** The license gate. Any source that is missing, unchecked, unclear or non-commercial stops the build. */
export function assertLicensed(ids: string[], licenses: License[], who: string) {
  for (const id of ids) {
    const r = licenses.find((l) => l.id === id);
    if (!r) throw new Error(`License gate: ${who} uses ${id}, which has no license record`);
    if (r.status !== "pass" || r.commercialUse !== "yes") throw new Error(`License gate: ${who} uses ${id}, which is not cleared (${r.license})`);
  }
}

/**
 * On 2026-12-23 the World Bank API served the "middle income" and "lower middle income" rows of
 * SE.PRM.UNER the wrong way round. We check it instead of trusting the label: people counted
 * divided by the rate gives the number of children behind the figure, which must match the published
 * school-age population, and middle income must equal lower middle plus upper middle.
 */
export function middleIncomeSchoolCode(wb: WB): "XN" | "XP" {
  const err = (code: string) => {
    const implied = wb.get("SE.PRM.UNER", code)[2019] / (wb.get("SE.PRM.UNER.ZS", code)[2019] / 100);
    return Math.abs(implied / wb.get("SP.PRM.TOTL.IN", "XP")[2019] - 1);
  };
  const [whole, part] = err("XP") < err("XN") ? (["XP", "XN"] as const) : (["XN", "XP"] as const);
  if (err(whole) > 0.08) throw new Error("School data: neither row matches the middle income school-age population");
  const c = wb.get("SE.PRM.UNER", whole)[2024], sum = wb.get("SE.PRM.UNER", part)[2024] + wb.get("SE.PRM.UNER", "XT")[2024];
  if (Math.abs(c / sum - 1) > 0.02) throw new Error("School data: the income groups do not add up");
  return whole;
}

export function scaleSeries(m: Mapping, wb: WB): { year: number; share: number; people: number }[] {
  const s = m.scale;
  if (s.kind === "rate") {
    const rate = wb.get(s.indicator, s.geo), pop = wb.get("SP.POP.TOTL", s.geo);
    const extra = s.base === "infants" ? [wb.get("SP.DYN.CBRT.IN", s.geo), wb.get("SP.DYN.IMRT.IN", s.geo)] : [];
    return yearsIn(rate, pop, ...extra).map((year) => {
      const share = affectedShare(rate[year], s.per, s.invert);
      const base = s.base === "infants" ? survivingInfants(pop[year], extra[0][year], extra[1][year]) : pop[year];
      return { year, share, people: peopleAffected(share, base) };
    });
  }
  if (s.kind === "groupRate") {
    const g = s.geos.map((geo) => ({ rate: wb.get(s.indicator, geo), pop: wb.get("SP.POP.TOTL", geo) }));
    return yearsIn(...g.flatMap((x) => [x.rate, x.pop])).map((year) => {
      const people = g.reduce((a, x) => a + peopleAffected(affectedShare(x.rate[year], s.per, s.invert), x.pop[year]), 0);
      return { year, people, share: (people / g.reduce((a, x) => a + x.pop[year], 0)) * 100 };
    });
  }
  if (s.kind === "count") {
    const n = wb.get(s.indicator, s.geo), pop = wb.get("SP.POP.TOTL", s.geo);
    return yearsIn(n, pop).map((year) => ({ year, people: n[year], share: (n[year] / pop[year]) * 100 }));
  }
  const geos = s.geos.map((x) => (x === "MIDDLE" ? middleIncomeSchoolCode(wb) : x));
  const g = geos.map((geo) => ({ n: wb.get(s.indicator, geo), r: wb.get(s.rateIndicator, geo) }));
  return yearsIn(...g.flatMap((x) => [x.n, x.r])).map((year) => {
    const people = g.reduce((a, x) => a + x.n[year], 0);
    const children = g.reduce((a, x) => a + x.n[year] / (x.r[year] / 100), 0);
    return { year, people, share: (people / children) * 100 };
  });
}

const FORMULA: Record<Mapping["scale"]["kind"], string> = {
  rate: "Published rate × matching population",
  groupRate: "Published rate × population, added up across the low, lower middle and upper middle income groups",
  count: "Published count",
  groupCount: "Published counts, added up across the low and middle income groups",
};

export function buildDataset(input: { wbTxt: string; crsTxt: string; mappings: unknown; licenses: unknown; rejected: unknown; retrieved: string; oecdRelease: string }): Dataset {
  const wb = readWorldBank(input.wbTxt), crs = readCrs(input.crsTxt);
  const mappings = Mapping.array().parse(input.mappings), licenses = License.array().parse(input.licenses);

  const problems: Problem[] = mappings.map((m) => {
    assertLicensed(m.sources, licenses, m.name);
    if (!m.sources.some((s) => s === m.scale.indicator)) throw new Error(`${m.name}: its main indicator is not listed in sources`);
    if (m.aidCodes.length && !m.sources.includes("OECD.CRS")) throw new Error(`${m.name}: aid codes without the OECD source`);
    const trend = scaleSeries(m, wb);
    const share = Object.fromEntries(trend.map((t) => [t.year, t.share])) as Series;
    if (longestGap(share) > 2) throw new Error(`${m.name}: gap longer than 2 years`);
    const last = trend[trend.length - 1];
    const ch = yearlyChange(share);

    let aid: Problem["aid"] = null;
    if (m.aidCodes.length) {
      const codes = m.aidCodes.map((code) => {
        const c = crs.get(code);
        if (!c) throw new Error(`${m.name}: no aid data for sector ${code}`);
        return { code, name: c.name, usd: c.usd };
      });
      const years = yearsIn(...codes.map((c) => c.usd));
      const total = Object.fromEntries(years.map((y) => [y, codes.reduce((a, c) => a + c.usd[y], 0)])) as Series;
      const avg = latestAverage(total);
      aid = {
        perPerson: aidPerPerson(avg.value, last.people), yearlyUsd: avg.value, from: avg.from, to: avg.to, priceYear: CRS_PRICE_YEAR,
        codes: codes.map((c) => ({ code: c.code, name: c.name, yearlyUsd: latestAverage(c.usd).value })),
        byYear: years.map((y) => ({ year: y, usd: total[y] })),
      };
    }
    const { scale, aidCodes: _a, ...text } = m;
    return {
      ...text, people: last.people, peopleYear: last.year, sharePct: last.share, aid, trend,
      change: { perYear: ch.value, from: ch.from, to: ch.to },
      yearsMismatch: aid ? yearsMismatch(last.year, aid.to) : false,
      formula: scale.kind === "rate" && scale.base === "infants" ? "Published rate × babies who survive their first year (births minus infant deaths)" : FORMULA[scale.kind],
    };
  });

  // Independent cross-check: world total minus high income should land close to our three-group sum.
  const crossChecks = (["SH.H2O.SMDW.ZS", "SH.STA.SMSS.ZS"] as const).map((ind) => {
    const y = 2024, lack = (g: string) => peopleAffected(affectedShare(wb.get(ind, g)[y], 100, true), wb.get("SP.POP.TOTL", g)[y]);
    const ours = problems.find((p) => p.sources.includes(ind))!.people, other = lack("1W") - lack("XD");
    return { what: `${ind}: three income groups added up, against world minus high income (${y})`, ours, other, diffPct: (ours / other - 1) * 100 };
  });
  for (const c of crossChecks) if (Math.abs(c.diffPct) > 5) throw new Error(`Cross-check failed: ${c.what}`);

  return Dataset.parse({ retrieved: input.retrieved, worldBankUpdated: wb.updated, oecdRelease: input.oecdRelease, problems, rejected: Rejected.array().parse(input.rejected), licenses, crossChecks });
}
