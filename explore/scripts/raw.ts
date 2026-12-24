/** Turns publisher API responses into the compact cache in data/raw, and reads that cache back. */
import type { Series } from "../src/lib/calc";

export const WB_PLAN: [string, string][] = [
  ["XO", "SI.POV.DDAY"], ["XO;1W", "SN.ITK.DEFC.ZS"], ["XO", "EG.ELC.ACCS.ZS"], ["XO", "SH.TBS.INCD"], ["XO", "SH.IMM.IDPT"],
  ["XO", "SP.DYN.CBRT.IN"], ["XO", "SP.DYN.IMRT.IN"], ["XO", "IT.NET.USER.ZS"], ["XM;XN;XT;XD;1W", "SH.H2O.SMDW.ZS"],
  ["XM;XN;XT;XD;1W", "SH.STA.SMSS.ZS"], ["XM;XN;XP;XT", "SE.PRM.UNER"], ["XM;XN;XP;XT", "SE.PRM.UNER.ZS"], ["1W", "SH.HIV.TOTL"],
  ["XO;XM;XN;XT;XD;1W", "SP.POP.TOTL"], ["XM;XN;XP;XT", "SP.PRM.TOTL.IN"],
];
/** World Bank group codes: XO low and middle income, XM low, XN lower middle, XP middle, XT upper middle, XD high, 1W world. */
export const wbUrl = (geo: string, ind: string, from: number, to: number) =>
  `https://api.worldbank.org/v2/country/${geo}/indicator/${ind}?format=json&per_page=1000&date=${from}:${to}`;

export const CRS_SECTORS = ["1000","112","11220","12240","12250","12263","13040","14020","14021","14022","14030","14031","14032","220","230","232","233","234","235","23630","23631","311","43071","43072","52010","72040"];
/** Official donors to developing countries, ODA, gross disbursements, constant prices, all channels and types. */
export const crsUrl = (from: number) =>
  `https://sdmx.oecd.org/dcd-public/rest/data/OECD.DCD.FSD,DSD_CRS@DF_CRS,1.8/ALLD.DPGC.${CRS_SECTORS.join("+")}.100._T._T.D.Q._T..USD?startPeriod=${from}&dimensionAtObservation=AllDimensions&format=csvfilewithlabels`;

const p8 = (v: unknown) => Number(Number(v).toPrecision(8));

interface WbRow { country: { id: string }; date: string; value: number | null }
export function compactWorldBank(ind: string, geo: string, json: [{ lastupdated: string }, WbRow[]]): string[] {
  if (!json[1]) throw new Error(`World Bank returned no data for ${ind}`);
  return geo.split(";").map((g) => {
    const rows = json[1].filter((x) => x.country.id === g && x.value != null).sort((a, b) => +a.date - +b.date);
    if (!rows.length) throw new Error(`World Bank has no ${ind} values for group ${g}`);
    return [ind, g, json[0].lastupdated, rows.map((x) => `${x.date}:${p8(x.value)}`).join(",")].join("|");
  });
}

export function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cell = "", quoted = false;
  for (const ch of line) {
    if (ch === '"') quoted = !quoted;
    else if (ch === "," && !quoted) { out.push(cell); cell = ""; }
    else cell += ch;
  }
  out.push(cell);
  return out;
}

export function compactCrs(csv: string): string {
  const lines = csv.trim().split(/\r?\n/);
  const head = parseCsvLine(lines[0]);
  const at = (k: string) => { const i = head.indexOf(k); if (i < 0) throw new Error(`CRS column ${k} is gone`); return i; };
  const rows: Record<string, { name: string; v: [string, number][] }> = {};
  for (const l of lines.slice(1)) {
    const f = parseCsvLine(l);
    if (f[at("BASE_PER")] !== String(CRS_PRICE_YEAR) || f[at("UNIT_MULT")] !== "6")
      throw new Error(`CRS price year or unit changed (${f[at("BASE_PER")]}, 10^${f[at("UNIT_MULT")]}). Update CRS_PRICE_YEAR on purpose.`);
    const s = (rows[f[at("SECTOR")]] ??= { name: f[at("Sector")], v: [] });
    s.v.push([f[at("TIME_PERIOD")], p8(f[at("OBS_VALUE")])]);
  }
  return Object.keys(rows).sort().map((s) => `${s}|${rows[s].name}|${rows[s].v.sort((a, b) => +a[0] - +b[0]).map((r) => r.join(":")).join(",")}`).join("\n") + "\n";
}
export const CRS_PRICE_YEAR = 2024;

const series = (t: string): Series => Object.fromEntries(t.split(",").map((p) => p.split(":").map(Number)));

export function readWorldBank(txt: string) {
  const m = new Map<string, Series>();
  let updated = "";
  for (const l of txt.trim().split("\n")) {
    const [ind, geo, upd, data] = l.split("|");
    m.set(`${ind}|${geo}`, series(data));
    if (ind === "SP.POP.TOTL") updated = upd;
  }
  const get = (ind: string, geo: string) => {
    const s = m.get(`${ind}|${geo}`);
    if (!s) throw new Error(`No cached data for ${ind} in ${geo}`);
    return s;
  };
  return { get, updated };
}

export function readCrs(txt: string) {
  return new Map(txt.trim().split("\n").map((l) => {
    const [code, name, data] = l.split("|");
    const usd = Object.fromEntries(Object.entries(series(data)).map(([y, v]) => [y, v * 1e6])) as Series;
    return [code, { name, usd }] as const;
  }));
}
