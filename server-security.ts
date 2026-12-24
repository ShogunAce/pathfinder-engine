import type { NextFunction, Request, Response } from "express";

/** Where this site may load things from. Anything else is refused by the browser. */
const FIREBASE = ["https://pathfinder-engine.firebaseapp.com", "https://problem-solver-map.firebaseapp.com"];
const CSP = {
  "default-src": ["'self'"],
  "script-src": ["'self'", "https://apis.google.com", "'wasm-unsafe-eval'"],
  "style-src": ["'self'", "'unsafe-inline'"],
  "img-src": ["'self'", "data:", "blob:", "https://*.googleusercontent.com", "https://www.google.com/images/cleardot.gif"],
  "font-src": ["'self'", "data:"],
  "connect-src": ["'self'", "blob:", "data:", "https://firestore.googleapis.com", "https://identitytoolkit.googleapis.com", "https://securetoken.googleapis.com", "https://www.googleapis.com", "https://apis.google.com"],
  "frame-src": [...FIREBASE, "https://accounts.google.com"],
  "worker-src": ["'self'", "blob:"],
  "object-src": ["'none'"], "base-uri": ["'self'"], "form-action": ["'self'"], "frame-ancestors": ["'self'"],
  "upgrade-insecure-requests": [],
};
export const cspText = Object.entries(CSP).map(([k, v]) => [k, ...v].join(" ")).join("; ");

export function securityHeaders(_req: Request, res: Response, next: NextFunction) {
  res.set({
    "Content-Security-Policy": cspText,
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "SAMEORIGIN",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    // Google sign-in opens a window and needs to talk back to this one.
    "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
  });
  next();
}
/** The AI routes cost money, so other websites may not call them from a visitor's browser. */
export function sameSite(req: Request, res: Response, next: NextFunction) {
  const from = req.get("sec-fetch-site");
  if (from && from !== "same-origin" && from !== "none") { res.status(403).json({ error: "This request came from another website." }); return; }
  if (!req.is("application/json")) { res.status(415).json({ error: "Please send JSON." }); return; }
  next();
}
/** Server code sits next to the site files. It must never be handed out. */
export function hidePrivate(req: Request, res: Response, next: NextFunction) {
  let p = ""; try { p = decodeURIComponent(req.path); } catch { res.status(400).type("text").send("Bad address"); return; }
  if (/(^|\/)(server\.cjs|\.)|\.map$/i.test(p)) { res.status(404).type("text").send("Not found"); return; }
  next();
}
/** Addresses that are real pages. Everything else gets the page with a 404, so search engines do not keep it. */
export const isPage = (p: string) => /^\/(app|tool|dashboard)?\/?$/.test(p) || /^\/brief\/[\w-]{1,128}\/?$/.test(p);

/** Plain words for a visitor. The real reason goes to the server log only. */
export function publicError(err: unknown): { status: number; error: string } {
  const s = String(err instanceof Error ? err.message : err).toLowerCase();
  if (/503|unavailable|high demand|overloaded|timeout|timed out|abort/.test(s)) return { status: 503, error: "The AI is very busy right now. Your words are still in the box. Please try again in a minute." };
  if (/429|quota|resource_exhausted|rate limit/.test(s)) return { status: 429, error: "The AI has had too many requests. Please try again in a minute." };
  return { status: 500, error: "Something went wrong on our side. Your words are still in the box. Please try again." };
}
/** Chat turns from a browser, cut to a safe size. The AI expects the first turn to be the person's. */
export function trimHistory(raw: unknown): { role: "user" | "model"; parts: { text: string }[] }[] {
  const turns = (Array.isArray(raw) ? raw : []).filter((t) => t && (t.role === "user" || t.role === "model") && typeof t.content === "string" && t.content.trim()).slice(-16)
    .map((t) => ({ role: t.role as "user" | "model", parts: [{ text: String(t.content).slice(0, 4000) }] }));
  while (turns.length && turns[0].role !== "user") turns.shift();
  return turns;
}
