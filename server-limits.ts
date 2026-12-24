import type { NextFunction, Request, Response } from "express";

/**
 * Keeps one visitor, or one busy day, from running up the AI bill.
 * Counts live in memory: each running copy of the server keeps its own, and they reset on a restart.
 * That stops casual abuse. A budget alert in Google Cloud is still the real safety net.
 */
export function limit(opts: { perHour: number; perDayTotal: number; what: string; now?: () => number }) {
  const HOUR = 3_600_000, DAY = 24 * HOUR, now = opts.now ?? Date.now;
  const seen = new Map<string, { n: number; ends: number }>();
  let day = { n: 0, ends: 0 };
  return (req: Request, res: Response, next: NextFunction) => {
    const t = now(), key = visitor(req.ip);
    if (t >= day.ends) day = { n: 0, ends: t + DAY };
    if (seen.size > 5000) for (const [k, v] of seen) if (t >= v.ends || seen.size > 20_000) seen.delete(k);
    let mine = seen.get(key);
    if (!mine || t >= mine.ends) seen.set(key, (mine = { n: 0, ends: t + HOUR }));
    if (mine.n >= opts.perHour) {
      const mins = Math.max(1, Math.ceil((mine.ends - t) / 60_000));
      res.setHeader("Retry-After", String(mins * 60));
      res.status(429).json({ error: `You have reached the limit of ${opts.perHour} ${opts.what} an hour. Please try again in ${mins} ${mins === 1 ? "minute" : "minutes"}.` });
      return;
    }
    if (day.n >= opts.perDayTotal) { res.status(429).json({ error: "Pathfinder is very busy today and has paused new AI requests. Please come back tomorrow. The problem map still works." }); return; }
    mine.n++; day.n++;
    next();
  };
}
/** One home internet line can hold billions of IPv6 addresses, so count the line and not the address. */
export const visitor = (ip = "unknown") => (ip.includes(":") && !ip.startsWith("::ffff:") ? ip.split(":").slice(0, 4).join(":") : ip);
export const envNumber = (name: string, fallback: number) => { const n = Number(process.env[name]); return Number.isFinite(n) && n > 0 ? n : fallback; };
