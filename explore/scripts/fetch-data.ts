/**
 * npm run explore:data        builds ../public/explore/data/problems.json from the cached extracts in data/raw
 * npm run explore:data:live   downloads fresh data from the World Bank and OECD first, then builds
 * The browser never calls either publisher. OECD limits downloads per hour: one live run makes one OECD request.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { buildDataset } from "./build-problems";
import { buildPlaces } from "./build-places";
import { bigJumps, checkLicense, wbMetaUrl } from "./guards";
import { compactCrs, compactWorldBank, crsUrl, WB_PLAN, wbUrl } from "./raw";

const read = (p: string) => readFileSync(p, "utf8");
const get = async (url: string) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} from ${url}`);
  return r.text();
};

if (process.argv.includes("--live")) {
  mkdirSync("data/raw/responses", { recursive: true });
  const year = new Date().getUTCFullYear();
  const lines: string[] = [];
  for (const [geo, ind] of WB_PLAN) {
    const body = await get(wbUrl(geo, ind, 2013, year));
    writeFileSync(`data/raw/responses/${ind}.json`, body);
    lines.push(...compactWorldBank(ind, geo, JSON.parse(body)));
  }
  const csv = await get(crsUrl(2021));
  writeFileSync("data/raw/responses/oecd-crs.csv", csv);
  const crs = compactCrs(csv);
  // Read every World Bank license again. A changed or conflicting one stops the refresh here.
  const today = new Date().toISOString().slice(0, 10);
  const records = JSON.parse(read("data/sources.json"));
  for (const id of new Set(WB_PLAN.map(([, ind]) => ind))) {
    checkLicense(id, JSON.parse(await get(wbMetaUrl(id))));
    records.find((r: { id: string }) => r.id === id).dateChecked = today;
  }
  writeFileSync("data/sources.json", JSON.stringify(records, null, 1) + "\n");
  // Write only after everything arrived, so a failed run never leaves half a cache.
  writeFileSync("data/raw/worldbank.txt", lines.join("\n") + "\n");
  writeFileSync("data/raw/oecd-crs.txt", crs);
  writeFileSync("data/raw/retrieved.json", JSON.stringify({ retrieved: new Date().toISOString().slice(0, 10), oecdRelease: "latest at retrieval" }, null, 2) + "\n");
}

const maps = JSON.parse(read("data/mappings.json"));
const data = buildDataset({
  wbTxt: read("data/raw/worldbank.txt"), crsTxt: read("data/raw/oecd-crs.txt"),
  mappings: maps.problems, rejected: maps.rejected, licenses: JSON.parse(read("data/sources.json")),
  ...JSON.parse(read("data/raw/retrieved.json")),
});
const out = "../public/explore/data/problems.json";
if (process.argv.includes("--live") && existsSync(out)) {
  const jumps = bigJumps(JSON.parse(read(out)).problems, data.problems);
  if (jumps.length && !process.argv.includes("--accept")) throw new Error(`Large changes need a person to look first. Rerun with --accept if they are right.\n${jumps.join("\n")}`);
}
mkdirSync("../public/explore/data", { recursive: true });
writeFileSync("../public/explore/data/problems.json", JSON.stringify(data, null, 1) + "\n");

const places = buildPlaces({ txt: read("data/raw/places.txt"), shapes: read("data/raw/shapes.txt"), measures: JSON.parse(read("data/measures.json")), licenses: data.licenses, tbWorld: data.problems.find((p) => p.id === "tb")!.people });
writeFileSync("../public/explore/data/places.json", JSON.stringify(places) + "\n");
console.table(places.measures.map((m) => ({ measure: m.name, countries: Object.keys(m.values).length, highest: Object.entries(m.values).sort((a, b) => b[1][0] - a[1][0]).slice(0, 2).map(([c, v]) => `${places.names[c]} ${v[0]} (${v[1]})`).join(", "), gate: "PASS" })));
console.log(`Cross-check TB countries added up: ${places.tbDiffPct.toFixed(2)}%`);
console.table(data.problems.map((p) => ({
  problem: p.name, people: `${(p.people / 1e6).toFixed(1)}M (${p.peopleYear})`,
  "aid per person": p.aid ? `$${p.aid.perPerson.toFixed(2)} (${p.aid.from} to ${p.aid.to})` : "no match",
  "yearly change": `${p.change.perYear.toFixed(2)}% (${p.change.from} to ${p.change.to})`, gate: "PASS",
})));
console.table(data.rejected.map((r) => ({ problem: r.name, gate: "FAIL", reason: r.reason })));
console.log(data.crossChecks.map((c) => `Cross-check ${c.what}: ${c.diffPct.toFixed(2)}%`).join("\n"));
