import { useEffect, useState, useSyncExternalStore } from "react";
import raw from "../../data/projects.json";
import { THEMES } from "./format";
import type { Theme } from "./schema";

/** Real projects run by other groups. Each was opened and read on its `checked` date. */
export interface Project {
  id: string; action: string; name: string; org: string; url: string; problems: string[]; how: How; where: string; helps: string; steps: string[];
  time: string | null; needs: string | null; note: string | null; live: { zooniverse?: string; hot?: number } | null; source: string; checked: string;
  /** Set when only people in these countries can take part. */ only: string[] | null;
}
export type How = "browser" | "home" | "outside" | "team";
export const HOWS: Record<How, string> = { browser: "in my browser", home: "from home", outside: "outside", team: "with a team" };
export const HOW_SHORT: Record<How, string> = { browser: "In your browser", home: "From home", outside: "Outside", team: "With a team" };

/** The ten problems on the map, then wider causes that are not on it. Causes have no theme color because they carry no data here. */
export const CAUSES: { id: string; label: string; theme?: Theme; words: RegExp }[] = [
  { id: "water", label: "unsafe water", theme: "water", words: /\b(water|river|lake|pipe|tap|well|stream)s?\b/i },
  { id: "sanitation", label: "poor sanitation", theme: "water", words: /\b(sanitation|toilets?|sewage|latrines?|hygiene)\b/i },
  { id: "hunger", label: "hunger", theme: "food", words: /\b(hunger|hungry|food|malnutrition|famine|farm\w*|crops?)\b/i },
  { id: "poverty", label: "poverty", theme: "income", words: /\b(poverty|poor people|income|homeless\w*|slums?)\b/i },
  { id: "electricity", label: "no electricity", theme: "energy", words: /\b(electricity|power (line|grid|cut)s?|energy|solar|blackouts?)\b/i },
  { id: "tb", label: "tuberculosis", theme: "health", words: /\b(tb|tuberculosis)\b/i },
  { id: "hiv", label: "HIV", theme: "health", words: /\b(hiv|aids)\b/i },
  { id: "vaccines", label: "missed vaccines", theme: "health", words: /\b(vaccin\w*|immuni\w*|measles)\b/i },
  { id: "school", label: "children out of school", theme: "learning", words: /\b(schools?|education|literacy|teach\w*|students?|reading)\b/i },
  { id: "offline", label: "people offline", theme: "connection", words: /\b(offline|internet|broadband|wifi|connectivity|censorship)\b/i },
  { id: "climate", label: "climate", words: /\b(climate|warming|weather|floods?|droughts?|heat|wildfires?|carbon)\b/i },
  { id: "ocean", label: "oceans", words: /\b(oceans?|seas?|coral|reefs?|plastics?|whales?|dolphins?|marine|fish\w*|coast)\b/i },
  { id: "wildlife", label: "wildlife", words: /\b(wildlife|animals?|species|birds?|forests?|bees?|extinct\w*|biodiversity|dolphins?)\b/i },
  { id: "space", label: "space", words: /\b(space|asteroids?|stars?|planets?|orbit\w*|satellites?)\b/i },
];
export const cause = (id: string) => CAUSES.find((c) => c.id === id)!;
export const causeColor = (id: string) => { const t = cause(id).theme; return t ? THEMES[t].color : null; };
export const PROJECTS = raw as Project[];
export const project = (id: string) => PROJECTS.find((p) => p.id === id);
export const forCause = (id: string, list = PROJECTS) => list.filter((p) => p.problems.includes(id)).sort((a, b) => a.problems.indexOf(id) - b.problems.indexOf(id) || +!!a.only - +!!b.only);
/** Projects someone in this country can join. With no country chosen, everything stays in. */
export const canJoin = (list: Project[], country: string) => (country ? list.filter((p) => !p.only || p.only.includes(country)) : list);
/** Best guess at which cause a sentence is about: the one it names most, earliest first. */
export function causeOf(text: string): string | null {
  const hits = CAUSES.map((c) => { const all = text.match(new RegExp(c.words.source, "gi")); return { id: c.id, n: all?.length ?? 0, at: text.search(c.words) }; }).filter((h) => h.n);
  return hits.sort((a, b) => b.n - a.n || a.at - b.at)[0]?.id ?? null;
}

// Live progress, asked for once per page.
export interface Live { checked: string; projects: Record<string, { open: boolean; done: number }> }
let asked: Promise<Live | null> | null = null;
export function useLive(): Live | null {
  const [live, set] = useState<Live | null>(null);
  useEffect(() => {
    let on = true;
    asked ??= fetch("/api/projects/status").then((r) => (r.ok ? r.json() : null)).catch(() => null);
    asked.then((d) => on && d?.projects && set(d));
    return () => { on = false; };
  }, []);
  return live;
}
/** Leaves out any project its own site now reports as finished. */
export const openOnly = (list: Project[], live: Live | null) => list.filter((p) => live?.projects[p.id]?.open !== false);

// A person's own list. It stays in this browser and is never sent anywhere.
export type Mark = "saved" | "joined";
const KEY = "pathfinder-projects", empty: Record<string, Mark> = {};
let marks: Record<string, Mark> | null = null;
const subs = new Set<() => void>();
const read = () => { if (!marks) { try { marks = JSON.parse(localStorage.getItem(KEY) ?? "{}"); } catch { marks = {}; } } return marks!; };
export function setMark(id: string, m: Mark | null) {
  const next = { ...read() }; if (m) next[id] = m; else delete next[id];
  marks = next; try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: the list lasts until the tab closes */ }
  subs.forEach((f) => f());
}
export const useMarks = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, read, () => empty);
