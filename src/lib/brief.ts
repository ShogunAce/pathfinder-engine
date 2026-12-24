import type { InnovationBrief } from "../types.ts";

/**
 * Turns anything claiming to be a brief into a safe one, or null.
 * AI replies, shared links and saved copies all pass through here, because any of them could be wrong or hostile.
 */
const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "").trim().slice(0, max) : "");
const list = (v: unknown, n: number) => (Array.isArray(v) ? v.slice(0, n) : []);
const obj = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});

/** Only ordinary https links on a normal public address may become a button. */
export function safeUrl(v: unknown): string {
  try {
    const u = new URL(text(v, 2000));
    const named = /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname) && !/\.(local|internal|localhost)$/i.test(u.hostname);
    if (u.protocol === "http:") u.protocol = "https:";
    return u.protocol === "https:" && named && !u.username && !u.password && !u.port ? u.href : "";
  } catch { return ""; }
}
export function shapeBrief(raw: unknown): InnovationBrief | null {
  const b = obj(raw), p = obj(b.problem_reframed), l = obj(b.landscape), g = obj(b.gaps), f = obj(b.first_move);
  const brief: InnovationBrief = {
    problem_reframed: { summary: text(p.summary, 2000), sub_problems: list(p.sub_problems, 8).map((x) => text(x, 400)).filter(Boolean) },
    landscape: { summary: text(l.summary, 2000), key_players: list(l.key_players, 10).map((x) => ({ name: text(obj(x).name, 200), what_they_do: text(obj(x).what_they_do, 600) })).filter((x) => x.name) },
    gaps: { summary: text(g.summary, 2000), openings: list(g.openings, 8).map((x) => text(x, 600)).filter(Boolean) },
    pathways: list(b.pathways, 8).map((x) => { const w = obj(x); return { platform: text(w.platform, 200), category: text(w.category, 60), why_fit: text(w.why_fit, 800), keywords: text(w.keywords, 400), search_url: safeUrl(w.search_url), first_step: text(w.first_step, 800) }; }).filter((w) => w.platform && w.search_url),
    first_move: { action: text(f.action, 800), why: text(f.why, 800), time_estimate: text(f.time_estimate, 80) },
  };
  return brief.problem_reframed.summary && brief.first_move.action ? brief : null;
}
