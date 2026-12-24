/**
 * npm run explore:places:live   downloads country figures from Gapminder and Our World in Data, and country shapes from
 * Natural Earth, straight from the files those groups publish on GitHub. Writes the compact caches in data/raw.
 * `npm run explore:data` then builds ../public/explore/data/places.json from the caches.
 */
import { writeFileSync } from "node:fs";
import { parseCsvLine } from "./raw";

const RAW = "https://raw.githubusercontent.com";
const GAP = `${RAW}/open-numbers/ddf--gapminder--systema_globalis/HEAD`, OWID = `${RAW}/owid/co2-data/master/owid-co2-data.csv`;
const NE = `${RAW}/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson`;
export const GAP_SERIES = [
  "extreme_poverty_percent_people_below_300_a_day", "at_least_basic_water_source_overall_access_percent", "at_least_basic_sanitation_overall_access_percent",
  "all_forms_of_tb_incidence_per_100000_estimated", "all_forms_of_tb_incidence_estimated", "children_out_of_school_primary", "internet_users",
];
const get = async (u: string) => { const r = await fetch(u); if (!r.ok) throw new Error(`${r.status} from ${u}`); return r.text(); };
const table = (csv: string) => {
  const [head, ...rows] = csv.trim().split(/\r?\n/), h = parseCsvLine(head);
  return rows.map((l) => { const c = parseCsvLine(l); return Object.fromEntries(h.map((k, i) => [k, c[i]])) as Record<string, string>; });
};
const today = new Date().toISOString().slice(0, 10), thisYear = new Date().getUTCFullYear(), out = [`#retrieved|${today}`];

const iso = new Map<string, string>();
for (const c of table(await get(`${GAP}/ddf--entities--geo--country.csv`))) if (/^[A-Z]{3}$/.test(c.iso3166_1_alpha3)) { iso.set(c.country, c.iso3166_1_alpha3); out.push(`#country|${c.iso3166_1_alpha3}|${c.name}`); }

/** Keeps the newest published value for each country. Years in the future are projections and are dropped. */
const newest = (id: string, rows: [string, number, number][]) => {
  const last = new Map<string, [number, number]>();
  for (const [c, y, v] of rows) if (c && y <= thisYear && Number.isFinite(v) && (last.get(c)?.[0] ?? 0) < y) last.set(c, [y, v]);
  if (last.size < 100) throw new Error(`${id}: only ${last.size} countries`);
  for (const [c, [y, v]] of [...last].sort()) out.push(`${id}|${c}|${y}|${Number(v.toPrecision(8))}`);
};
for (const id of GAP_SERIES)
  newest(id, table(await get(`${GAP}/countries-etc-datapoints/ddf--datapoints--${id}--by--geo--time.csv`)).filter((r) => r[id] !== "").map((r) => [iso.get(r.geo) ?? "", +r.time, +r[id]]));

const co2 = table(await get(OWID)).filter((r) => r.co2_per_capita !== "");
newest("co2_per_capita", co2.filter((r) => /^[A-Z]{3}$/.test(r.iso_code)).map((r) => [r.iso_code, +r.year, +r.co2_per_capita]));
for (const r of co2) if (r.country === "World" && +r.year >= 1990) out.push(`#world|co2_per_capita|${r.year}|${r.co2_per_capita}`);

// Equal Earth projection: countries keep their true size compared with each other.
const A = [1.340264, -0.081106, 0.000893, 0.003796], K = Math.sqrt(3) / 2, S = 1000 / (2 * 2.7066299);
const project = ([lon, lat]: number[]) => {
  const t = Math.asin(K * Math.sin((lat * Math.PI) / 180)), t2 = t * t, t6 = t2 ** 3, l = (lon * Math.PI) / 180;
  const x = (l * Math.cos(t)) / (K * (A[0] + 3 * A[1] * t2 + t6 * (7 * A[2] + 9 * A[3] * t2))), y = t * (A[0] + A[1] * t2 + t6 * (A[2] + A[3] * t2));
  return `${(500 + x * S).toFixed(1)} ${(243.4 - y * S).toFixed(1)}`;
};
const shapes: string[] = [];
for (const f of JSON.parse(await get(NE)).features) {
  const id = f.properties.ISO_A3_EH; if (f.properties.NAME === "Antarctica") continue;
  const polys: number[][][][] = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  const d = polys.flatMap((p) => p.map((ring) => { const pts = ring.map(project).filter((s, i, a) => s !== a[i - 1]); return pts.length > 3 ? `M${pts.join("L")}Z` : ""; })).join("");
  if (d) shapes.push(`${/^[A-Z]{3}$/.test(id) ? id : "-"}|${d}`);
}
writeFileSync("data/raw/places.txt", out.join("\n") + "\n");
writeFileSync("data/raw/shapes.txt", shapes.sort().join("\n") + "\n");
console.log(`${out.length} lines, ${shapes.length} shapes`);
