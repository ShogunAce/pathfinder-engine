import { useEffect, useState, useSyncExternalStore } from "react";
import type { PlaceMeasure, Places } from "./places-schema";

export const PLACES_URL = "/explore/data/places.json";
/** Source records used by the country pages. */
export const PLACE_SOURCES = ["GAP.SG", "OWID.CO2", "NE.110M"];
let asked: Promise<Places | null> | null = null;
/** undefined while loading, null when it could not load. */
export function usePlaces(): Places | null | undefined {
  const [d, set] = useState<Places | null | undefined>();
  useEffect(() => { let on = true; asked ??= fetch(PLACES_URL).then((r) => (r.ok ? r.json() : null)).catch(() => null); asked.then((x) => { if (!x) asked = null; if (on) set(x); }); return () => { on = false; }; }, []);
  return d;
}
export function show(m: Pick<PlaceMeasure, "unit">, v: number): string {
  if (m.unit === "percent") return v > 0 && v < 0.1 ? "Under 0.1%" : `${v < 10 ? v.toFixed(1) : Math.round(v)}%`;
  if (m.unit === "count") return v >= 1e6 ? `${(v / 1e6).toFixed(1)} million` : Math.round(v).toLocaleString("en-US");
  return v < 10 ? v.toFixed(1) : Math.round(v).toLocaleString("en-US");
}
export const step = (m: PlaceMeasure, v: number) => m.breaks.filter((b) => v >= b).length;
export function rank(m: PlaceMeasure, id: string) {
  const all = Object.values(m.values).map((x) => x[0]), v = m.values[id]?.[0];
  return v === undefined ? null : { above: all.filter((x) => x < v).length, others: all.length - 1 };
}
export const top = (m: PlaceMeasure, n = 6) => Object.entries(m.values).sort((a, b) => b[1][0] - a[1][0]).slice(0, n);
/** Measures for one country, starting where it stands out most. A place in line, never a claim about what matters most. */
export function standsOut(p: Places, id: string) {
  return p.measures.flatMap((m) => { const r = rank(m, id); return r ? [{ m, r, value: m.values[id] }] : []; }).sort((a, b) => b.r.above / b.r.others - a.r.above / a.r.others);
}

// The country a person chose. It stays in this browser.
const KEY = "pathfinder-country", subs = new Set<() => void>();
let memory = "";
const read = () => { try { return localStorage.getItem(KEY) ?? ""; } catch { return memory; } };
export function setCountry(id: string) { memory = id; try { if (id) localStorage.setItem(KEY, id); else localStorage.removeItem(KEY); } catch { /* lasts until the tab closes */ } subs.forEach((f) => f()); }
export const useCountry = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, read, () => "");
