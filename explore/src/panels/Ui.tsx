import { ArrowRight } from "@phosphor-icons/react/dist/csr/ArrowRight";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BRIEFS } from "../lib/missions";
import { SKOOL_URL } from "../lib/site";

/** The one main action on a screen. */
export function Go({ href, onClick, children, disabled }: { href?: string; onClick?(): void; children: ReactNode; disabled?: boolean }) {
  const inside = <><span>{children}</span><i className="nub"><ArrowRight size={16} weight="bold" aria-hidden="true" /></i></>;
  return href ? <a className="go" href={href}>{inside}</a> : <button className="go" onClick={onClick} disabled={disabled}>{inside}</button>;
}
/** Content rises in once as it enters the screen. Off when a person asks for less motion. */
export function Rise({ children, className = "", as: Tag = "div" }: { children: ReactNode; className?: string; as?: "div" | "section" | "li" }) {
  const ref = useRef<HTMLElement>(null), [seen, setSeen] = useState(false);
  useEffect(() => { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { rootMargin: "0px 0px -8% 0px" }); io.observe(ref.current!); return () => io.disconnect(); }, []);
  return <Tag ref={ref as never} className={`rise ${seen ? "in" : ""} ${className}`}>{children}</Tag>;
}
export function CopyButton({ text, children, done = "Copied" }: { text: string; children: ReactNode; done?: string }) {
  const [s, set] = useState<"" | "ok" | "no">("");
  useEffect(() => { if (!s) return; const t = setTimeout(() => set(""), 2600); return () => clearTimeout(t); }, [s]);
  return <button className="quiet" onClick={async () => { try { await navigator.clipboard.writeText(text); set("ok"); } catch { set("no"); } }}><span role="status">{s === "ok" ? done : s === "no" ? "Copying was blocked" : children}</span></button>;
}
export const Skool = ({ children }: { children: ReactNode }) => (SKOOL_URL ? <a href={SKOOL_URL} target="_blank" rel="noreferrer">{children}</a> : <>{children}</>);
export const isProblem = (k: string) => BRIEFS.some((b) => b.id === k);
