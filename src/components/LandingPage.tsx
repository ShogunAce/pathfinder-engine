import React, { useState } from "react";
import type { User } from "firebase/auth";
import { ProjectFinder } from "../../explore/src/projects/Projects";
import { BriefParts, ProblemIndex, WaysIn, WhoFor } from "./LandingSections.tsx";
import { EarthGlobe } from "./EarthGlobe.tsx";
import { Story } from "../../explore/src/scene/Story";
import {
  MapPin,
  LogOut,
  Menu,
  X,
} from "lucide-react";

interface LandingPageProps {
  onGetStarted: () => void;
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onNavigateDashboard: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onGetStarted,
  user,
  authLoading,
  onSignIn,
  onSignOut,
  onNavigateDashboard,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);

  const scrollToSection = (id: string) => {
    setMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="relative min-h-screen bg-[var(--void)] text-[var(--ink)] overflow-x-clip">
      {/* Background ambient field */}
      <div className="field" aria-hidden="true">
        <div className="orb orb-a" />
        <div className="orb orb-b" />
        <div className="orb orb-c" />
        <div className="grid-veil" />
      </div>

      <div className="grain" aria-hidden="true">
        <svg xmlns="http://www.w3.org/2000/svg">
          <filter id="gr">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.82"
              numOctaves="3"
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#gr)" />
        </svg>
      </div>

      {/* Floating Pill Navigation */}
      <header className="fixed top-0 left-0 right-0 z-50 flex justify-center p-4 sm:p-6 pointer-events-none">
        <div className="nav-pill pointer-events-auto flex items-center justify-between gap-3 sm:gap-6">
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="mark flex items-center gap-2.5 text-left group focus:outline-none"
          >
            <span className="mark-bead" />
            <span className="font-mono text-xs sm:text-sm tracking-wider uppercase font-semibold text-zinc-100">
              Pathfinder Engine
            </span>
          </button>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-5 text-xs sm:text-sm text-[var(--mute)]">
            <button onClick={() => scrollToSection("projects")} className="hover:text-[var(--ink)] transition-colors">
              Projects
            </button>
            <a href="/explore/" className="hover:text-[var(--ink)] transition-colors">
              Explore problems
            </a>
            <button
              onClick={() => scrollToSection("what")}
              className="hover:text-[var(--ink)] transition-colors"
            >
              What it does
            </button>
            <button onClick={() => scrollToSection("pathways")}
              className="hover:text-[var(--ink)] transition-colors"
            >
              Where to go
            </button>
          </nav>

          {/* Nav Controls */}
          <div className="flex items-center gap-2.5">
            {/* User Auth controls */}
            {authLoading ? (
              <div className="w-16 h-7 bg-white/5 rounded-full animate-pulse" />
            ) : user ? (
              <div className="flex items-center gap-2 pl-2 border-l border-[var(--hair)]">
                <button
                  id="btn-nav-journey"
                  onClick={onNavigateDashboard}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--hair)] text-[var(--sky)] hover:bg-[var(--hair-strong)] transition-all border border-[var(--hair)]"
                >
                  <MapPin className="w-3 h-3 text-[var(--foam)]" />
                  <span className="hidden sm:inline">My Journey</span>
                </button>
                <button
                  onClick={onSignOut}
                  className="p-1 text-zinc-400 hover:text-rose-400 transition-colors"
                  title="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                id="btn-nav-google-signin"
                onClick={onSignIn}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium text-zinc-300 bg-white/5 hover:bg-white/10 border border-white/10 transition"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.36 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.36 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                  />
                </svg>
                <span>Sign in</span>
              </button>
            )}

            {/* Primary Get Started Button */}
            <button
              id="btn-nav-get-started"
              onClick={onGetStarted}
              className="btn btn-primary text-xs sm:text-sm max-sm:!px-4 max-sm:!py-2"
            >
              <span className="whitespace-nowrap">Get Started</span>
              <span className="pip max-sm:!hidden">
                <svg viewBox="0 0 24 24">
                  <path d="M6 18 18 6M9 6h9v9" />
                </svg>
              </span>
            </button>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="md:hidden p-2 rounded-full text-zinc-300 bg-white/5 border border-white/10"
              aria-label="Toggle menu"
            >
              {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Sheet */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 bg-[var(--void)]/95 backdrop-blur-2xl flex flex-col justify-center items-center gap-6 p-8 md:hidden">
          <button onClick={() => scrollToSection("projects")} className="text-2xl font-display font-medium text-zinc-200">
              Projects
            </button>
            <a href="/explore/" className="text-2xl font-display font-medium text-zinc-200">
            Explore problems
          </a>
          <button
            onClick={() => scrollToSection("what")}
            className="text-2xl font-display font-medium text-zinc-200"
          >
            What it does
          </button>
          <button onClick={() => scrollToSection("pathways")}
            className="text-2xl font-display font-medium text-zinc-200"
          >
              Where to go
            </button>
          <button
            onClick={() => {
              setMenuOpen(false);
              onGetStarted();
            }}
            className="btn btn-primary btn-lg mt-4"
          >
            <span>Get Started</span>
            <span className="pip">
              <svg viewBox="0 0 24 24">
                <path d="M6 18 18 6M9 6h9v9" />
              </svg>
            </span>
          </button>
        </div>
      )}

      {/* MAIN SHELL */}
      <main className="shell">
        {/* HERO: the problem map rises behind the headline, and scrolling teaches how to read it */}
        <Story
          wrap="wrap"
          fallback={<EarthGlobe />}
          hero={
            <div className="space-y-6">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-light tracking-tight leading-[1.05] text-[var(--ink)]">
                Turn a problem you care about into{" "}
                <span className="serif grad">your first real move</span>.
              </h1>
              <p className="lede text-base sm:text-lg leading-relaxed lg:!max-w-[25rem] xl:!max-w-[29rem]">
                Join a real project in the next few minutes, or bring your own problem and get a
                clear brief with a first step.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button id="btn-hero-projects" onClick={() => scrollToSection("projects")} className="btn btn-primary btn-lg">
                  <span>Find a project to join</span>
                  <span className="pip"><svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6" /></svg></span>
                </button>
                <button id="btn-hero-get-started" onClick={onGetStarted} className="btn btn-ghost btn-hero-ghost">I have my own problem</button>
              </div>
            </div>
          }
          end={
            <div className="flex flex-wrap items-center gap-3 pt-7">
              <button onClick={() => scrollToSection("projects")} className="btn btn-primary btn-lg"><span>Find a project to join</span><span className="pip"><svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6" /></svg></span></button>
              <a id="btn-story-explore" href="/explore/" className="btn btn-ghost btn-hero-ghost">Explore the map</a>
            </div>
          }
        />

        <section id="projects" className="wrap band">
          <div className="band-head">
            <h2>Join something real today</h2>
            <p>Other groups run these projects, and they need people. Finish the sentence, pick a card and start.</p>
          </div>
          <ProjectFinder />
        </section>

        <ProblemIndex />
        <BriefParts onGetStarted={onGetStarted} />
        <WhoFor />
        <WaysIn />

        {/* CLOSING */}
        <section className="closing">
          <h2>The problem you keep thinking about is a good place to start.</h2>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button id="btn-bottom-get-started" onClick={onGetStarted} className="btn btn-primary btn-lg">
              <span>Write my problem</span>
              <span className="pip"><svg viewBox="0 0 24 24"><path d="M6 18 18 6M9 6h9v9" /></svg></span>
            </button>
            <button onClick={() => scrollToSection("projects")} className="btn btn-ghost btn-hero-ghost">Find a project</button>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="py-12 border-t border-[var(--hair)] wrap">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6 text-sm text-[var(--mute)]">
            <div className="flex items-center gap-2.5">
              <span className="mark-bead" />
              <span className="font-mono tracking-widest uppercase font-semibold text-zinc-200">
                Pathfinder Engine
              </span>
            </div>
            <div className="flex flex-wrap justify-center gap-6">
              <button
                onClick={() => scrollToSection("what")}
                className="hover:text-[var(--ink)] transition-colors"
              >
                What it does
              </button>
              <button onClick={() => scrollToSection("pathways")}
                className="hover:text-[var(--ink)] transition-colors"
              >
              Where to go
            </button>
              <button
                onClick={onGetStarted}
                className="hover:text-[var(--ink)] transition-colors font-medium text-[var(--foam)]"
              >
                Get Started
              </button>
            </div>
            <a href="/explore/#country" className="hover:text-[var(--ink)]">Your country</a>
            <a href="/explore/#privacy" className="hover:text-[var(--ink)]">Privacy and rules</a>
            <a href="https://www.skool.com/ai-solutions-strategies-7773" target="_blank" rel="noreferrer" className="hover:text-[var(--ink)]">
              Innovators of Tomorrow
            </a>
          </div>
        </footer>
      </main>
    </div>
  );
};
