import { useEffect, useState } from "react";
import { PAGES } from "../lib/site";
import { moveLink } from "../lib/handoff";
import { isProblem, Skool } from "./Ui";

export function Nav({ here }: { here: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [here]);
  useEffect(() => {
    document.documentElement.classList.toggle("locked", open);
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", key);
    return () => { removeEventListener("keydown", key); document.documentElement.classList.remove("locked"); };
  }, [open]);
  const links = PAGES.map(([k, label], i) => <a key={k} href={`#${k}`} aria-current={here === k ? "page" : undefined} style={{ "--i": i } as React.CSSProperties} onClick={() => setOpen(false)}>{label}</a>);
  return (
    <>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.querySelector<HTMLElement>("main")?.focus(); }}>Skip to content</a>
      <header className="bar">
        <a className="brand" href="/" aria-label="Pathfinder Engine, home"><i className="bead" aria-hidden="true" /><span>Pathfinder Engine</span></a>
        <nav className="wide" aria-label="Main">{links}</nav>
        <a className="pick" href={isProblem(here) ? moveLink(here) : "/app"}><span className="wide-only">Find my first move</span><span className="phone-only">First move</span></a>
        <button className={`burger ${open ? "x" : ""}`} aria-expanded={open} aria-controls="menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}><i /><i /></button>
      </header>
      <nav id="menu" className={`sheet ${open ? "on" : ""}`} aria-label="Main" inert={!open}>{links}<a href="#pick" style={{ "--i": 7 } as React.CSSProperties} onClick={() => setOpen(false)}>Post a pick</a></nav>
    </>
  );
}
export const Footer = () => (
  <footer className="foot">
    <p>Built by <Skool>Innovators of Tomorrow</Skool>, a think tank for people who want to work on big problems.</p>
    <p>Data from the World Bank, the OECD, Gapminder and Our World in Data. They do not endorse this site.</p>
    <p className="links"><a href="/">Pathfinder Engine home</a><a href="#sources">Sources and formulas</a><a href="#climate">Climate</a><a href="#privacy">Privacy and rules</a></p>
  </footer>
);
