import React, { useEffect, useState } from "react";
import { causeOf } from "../../explore/src/lib/projects";
import { ProjectsFor } from "../../explore/src/projects/Projects";

const STEPS = ["Making the problem clear", "Finding who is already on it", "Looking for gaps a newcomer can fill", "Searching for projects to join", "Choosing your first move"];

/** The wait is useful: projects for the same cause are already on screen. */
export const LoadingState: React.FC<{ problemPrompt: string }> = ({ problemPrompt }) => {
  const [step, setStep] = useState(0), causeId = causeOf(problemPrompt) ?? "climate", guessed = !causeOf(problemPrompt);
  useEffect(() => {
    const t = setInterval(() => setStep((n) => Math.min(n + 1, STEPS.length - 1)), 2400);
    return () => clearInterval(t);
  }, []);
  return (
    <div id="loading-brief-state" className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-12">
      <div className="space-y-5">
        <h1 className="text-3xl sm:text-4xl font-display font-light tracking-tight text-[var(--ink)]">Writing your brief</h1>
        <p className="text-[var(--mute)] max-w-2xl line-clamp-2">{problemPrompt}</p>
        <div className="flex gap-1.5 max-w-2xl" aria-hidden="true">
          {STEPS.map((s, i) => <i key={s} className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${i < step ? "bg-[var(--foam)]" : i === step ? "bg-[var(--foam)] animate-pulse" : "bg-white/10"}`} />)}
        </div>
        <p role="status" className="text-[var(--ink)]">{STEPS[step]}</p>
      </div>
      <section className="load-projects">
        <h2>{guessed ? "While you wait, here are open projects" : "While you wait, you could join one of these"}</h2>
        <p>Projects open in a new tab. Your brief will be here when you come back.</p>
        <ProjectsFor causeId={causeId} max={3} />
      </section>
    </div>
  );
};
