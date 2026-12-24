/**
 * Asks Zooniverse and the Humanitarian OpenStreetMap Team how far along their projects are, so the site can show
 * real progress and hide a project once it is finished. One check serves every visitor for six hours.
 * If a check fails, that project is left out of the answer and the site shows the date we last checked it by hand.
 */
import projects from "./explore/data/projects.json";

export interface Status { open: boolean; done: number }
type Live = { zooniverse?: string; hot?: number } | null;
const HOURS = 3_600_000, ZOO = { Accept: "application/vnd.api+json; version=1", "Content-Type": "application/json" };

export async function readStatus(live: NonNullable<Live>, get: typeof fetch = fetch): Promise<Status | null> {
  const load = async (url: string, headers?: Record<string, string>) => {
    const r = await get(url, { headers, signal: AbortSignal.timeout(8000) });
    return r.ok ? r.json() : null;
  };
  try {
    if (live.zooniverse) {
      const p = (await load(`https://www.zooniverse.org/api/projects?slug=${encodeURIComponent(live.zooniverse)}`, ZOO))?.projects?.[0];
      return p && typeof p.completeness === "number" ? { open: p.state === "live" && p.completeness < 1, done: Math.min(1, Math.max(0, p.completeness)) } : null;
    }
    const p = await load(`https://tasking-manager-production-api.hotosm.org/api/v2/projects/${live.hot}/`);
    return p && typeof p.percentMapped === "number" ? { open: p.status === "PUBLISHED" && p.percentMapped < 100, done: p.percentMapped / 100 } : null;
  } catch { return null; }
}

let cache: { at: number; body: Promise<{ checked: string; projects: Record<string, Status> }> } | null = null;
export function projectStatus(get: typeof fetch = fetch, now = Date.now()) {
  if (!cache || now - cache.at > 6 * HOURS) {
    const list = (projects as { id: string; live: Live }[]).filter((p) => p.live);
    cache = { at: now, body: Promise.all(list.map(async (p) => [p.id, await readStatus(p.live!, get)] as const)).then((all) => {
      const good = all.filter((x): x is [string, Status] => x[1] !== null);
      // Nothing came back, so try again in ten minutes instead of six hours.
      if (!good.length && cache) cache.at = now - 6 * HOURS + 600_000;
      return { checked: new Date(now).toISOString().slice(0, 10), projects: Object.fromEntries(good) };
    }) };
  }
  return cache.body;
}
