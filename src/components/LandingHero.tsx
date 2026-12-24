import React, { useDeferredValue, useEffect, useState } from "react";
import { cause, causeOf } from "../../explore/src/lib/projects";
import { ProjectsFor } from "../../explore/src/projects/Projects";
import { MapPicks } from "./MapPicks.tsx";
import { AlertCircle, RefreshCw } from "lucide-react";

interface LandingHeroProps {
  onSubmit: (problemText: string) => void;
  isLoading: boolean;
  initialValue?: string;
  errorMessage?: string | null;
}

const DRAFT = "pathfinder-draft", ADULT = "pathfinder-adult";
const readAdult = () => { try { return localStorage.getItem(ADULT) === "yes"; } catch { return false; } };
const readDraft = () => { try { return localStorage.getItem(DRAFT) ?? ""; } catch { return ""; } };

const EXAMPLE_PROBLEMS = [
  "I love dolphins and want to help scientists identify and track them from photos, but I don't have any research background.",
  "I want to help monitor the health and water quality of the lakes and coast near me using just my phone.",
  "I want to use online research skills to help find missing people, but I don't know where volunteers actually do that.",
  "Disaster responders can't reach vulnerable communities because huge areas simply aren't on any map yet.",
  "I'm a developer who wants to join a real team using AI to solve a humanitarian or environmental problem, not just build demos.",
];

export const LandingHero: React.FC<LandingHeroProps> = ({
  onSubmit,
  isLoading,
  initialValue = "",
  errorMessage,
}) => {
  const [problem, setProblem] = useState(() => initialValue || readDraft());
  const [adult, setAdult] = useState(readAdult), [askAge, setAskAge] = useState(false);
  const about = causeOf(useDeferredValue(problem));
  // A refresh or a wrong turn should not lose what someone wrote.
  useEffect(() => { try { localStorage.setItem(DRAFT, problem); } catch { /* private mode */ } }, [problem]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    if (!problem.trim()) {
      const textarea = document.getElementById("problem-input-field") as HTMLTextAreaElement | null;
      textarea?.focus();
      return;
    }
    if (!adult) { setAskAge(true); document.getElementById("age-check")?.focus(); return; }
    onSubmit(problem.trim());
  };

  const handleSelectExample = (example: string) => {
    setProblem(example);
  };

  return (
    <section
      id="landing-hero-section"
      className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-16"
    >
      <div className="flex flex-col items-center text-center space-y-6">

        {/* Main Headline */}
        <h1
          id="hero-main-heading"
          className="text-balance text-3xl sm:text-5xl font-display font-light tracking-tight text-[var(--ink)] max-w-3xl leading-[1.1]"
        >
          What problem do you want to work on?
        </h1>

        {/* Subhead */}
        <p
          id="hero-subhead"
          className="lede text-base sm:text-lg text-[var(--mute)] max-w-2xl font-light leading-relaxed"
        >
          Write it in your own words. You get back who is working on it, where you fit, and one thing to do first.
        </p>

        {/* Error message banner if any */}
        {errorMessage && (
          <div
            id="error-banner"
            className="w-full max-w-2xl bg-rose-950/40 border border-rose-500/30 rounded-2xl p-4 text-rose-200 text-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-left shadow-lg backdrop-blur-sm"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-rose-200">The brief was not written</p>
                <p className="text-rose-300/80 text-xs sm:text-sm mt-0.5 leading-relaxed">{errorMessage}</p>
              </div>
            </div>
            {problem.trim() && (
              <button
                id="btn-retry-brief"
                type="button"
                onClick={handleSubmit}
                disabled={isLoading}
                className="self-end sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-100 bg-rose-900/60 hover:bg-rose-800/80 border border-rose-600/40 transition-all shrink-0 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
                <span>Retry</span>
              </button>
            )}
          </div>
        )}

        {/* Double-bezel input card */}
        <form
          id="problem-input-form"
          onSubmit={handleSubmit}
          className="w-full max-w-2xl mt-4 text-left"
        >
          <div className="bezel">
            <div className="core p-4 sm:p-5 flex flex-col gap-4">
              <textarea
                id="problem-input-field"
                rows={4}
                value={problem}
                onChange={(e) => setProblem(e.target.value)}
                placeholder="What bothers you? Say it the way you would tell a friend."
                disabled={isLoading}
                aria-label="Your problem"
                onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleSubmit(e); }}
                style={{ color: "#F4F7FA" }}
                maxLength={5000}
                className="w-full resize-none text-base sm:text-lg text-[#F4F7FA] placeholder:text-zinc-500 bg-transparent border-none focus:outline-none focus:ring-0 leading-relaxed font-light"
                required
              />

              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-3 border-t border-[var(--hair)]">
                <span className="text-xs text-[var(--mute)] font-light">
                  Messy is fine. No degree needed.
                </span>

                <button
                  id="btn-generate-brief"
                  type="submit"
                  disabled={isLoading}
                  className="btn btn-primary w-full sm:w-auto text-sm shrink-0 cursor-pointer disabled:cursor-wait"
                >
                  <span className="font-semibold tracking-tight">
                    {isLoading ? "Generating brief..." : "Generate my brief"}
                  </span>
                  <span className="pip">
                    <svg viewBox="0 0 24 24" className="w-4 h-4 stroke-[2.5] fill-none stroke-current">
                      <path d="M6 18 18 6M9 6h9v9" />
                    </svg>
                  </span>
                </button>
              </div>
            </div>
          </div>
        </form>

        <div className="w-full max-w-2xl text-left text-sm text-[var(--mute)] space-y-2">
          <label className="flex items-start gap-3 py-2 text-[var(--ink)] cursor-pointer">
            <input id="age-check" type="checkbox" checked={adult} aria-describedby="age-why" className="mt-0.5 w-5 h-5 shrink-0 accent-[#A9E7CD]"
              onChange={(e) => { setAdult(e.target.checked); setAskAge(false); try { if (e.target.checked) localStorage.setItem(ADULT, "yes"); else localStorage.removeItem(ADULT); } catch { /* asks again next time */ } }} />
            <span>I am 18 or older</span>
          </label>
          <p id="age-why" className={askAge ? "text-[#ffd9a8]" : ""}>{askAge && <b>Please tick the box first. </b>}Google's Gemini AI writes the brief, and Google asks for adults only. Younger? <a href="/explore/#projects" className="underline underline-offset-4 text-[var(--sky)]">Join a project</a> or <a href="/explore/" className="underline underline-offset-4 text-[var(--sky)]">explore the map</a>, no AI needed.</p>
          <p>Leave out names and private details. Nobody else sees your brief unless you share it. <a href="/explore/#privacy" className="underline underline-offset-4 text-[var(--sky)]">Privacy and rules</a></p>
        </div>

        {about && (
          <section className="load-projects w-full pt-4 text-left">
            <h2>Already open: projects about {cause(about).label}</h2>
            <p>You can join one now and still get your brief.</p>
            <ProjectsFor causeId={about} max={3} />
          </section>
        )}

        

        <MapPicks onPick={(text) => { setProblem(text); document.getElementById("problem-input-field")?.scrollIntoView({ block: "center", behavior: "smooth" }); }} disabled={isLoading} />

        {/* Example problem prompts */}
        <div id="example-prompts-container" className="w-full max-w-2xl pt-4 text-left">
          <p className="tag text-[11px] mb-3">
            Or start from one of these
          </p>
          <div className="flex flex-col sm:flex-row flex-wrap gap-2.5">
            {EXAMPLE_PROBLEMS.map((example, idx) => (
              <button
                key={idx}
                id={`btn-example-${idx}`}
                type="button"
                onClick={() => handleSelectExample(example)}
                disabled={isLoading}
                className="example-pill w-full sm:w-auto"
              >
                <span className="text-[var(--foam)] font-serif text-base leading-none select-none shrink-0">&ldquo;</span>
                <span className="flex-1 text-xs sm:text-[13px] font-normal leading-snug">
                  {example}
                </span>
                <span className="text-[var(--foam)] font-serif text-base leading-none select-none shrink-0">&rdquo;</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
