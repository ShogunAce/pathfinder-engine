/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { Header } from "./components/Header.tsx";
import { LandingPage } from "./components/LandingPage.tsx";
import { LandingHero } from "./components/LandingHero.tsx";
import { BriefView } from "./components/BriefView.tsx";
import { LoadingState } from "./components/LoadingState.tsx";
import { Dashboard } from "./components/Dashboard.tsx";
import { Footer } from "./components/Footer.tsx";
import {
  auth,
  signInWithGoogle,
  logOut,
  findBrief,
  keepLast,
  newBriefId,
  readLast,
  saveToJourney,
  shareBrief,
  signInProblem,
} from "./lib/firebase.ts";
import { DATA_URL } from "../explore/src/lib/site";
import { problemPrompt } from "../explore/src/lib/handoff";
import type { Problem } from "../explore/src/lib/schema";
import { shapeBrief } from "./lib/brief.ts";
import type { BriefResponse, GenerateBriefResponse } from "./types.ts";
import { Compass, RotateCcw } from "lucide-react";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [problemText, setProblemText] = useState("");
  const [brief, setBrief] = useState<BriefResponse | null>(null);
  const [briefId, setBriefId] = useState<string | null>(null);
  const [copies, setCopies] = useState({ shared: false, saved: false });
  const [suggestions, setSuggestions] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Views:
  // "landing" -> New Landing Page with 7 sections & Earth Globe
  // "workspace" -> Tool where user inputs problem (/app)
  // "loading" -> Animated step progression during Gemini generation
  // "result" -> The 6 result cards
  // "dashboard" -> My Journey dashboard
  // "fetching-brief" -> Loading /brief/:id
  // "not-found" -> 404 for invalid brief ID
  const [view, setView] = useState<
    "landing" | "workspace" | "loading" | "result" | "dashboard" | "not-found" | "fetching-brief"
  >("landing");

  const [currentRoute, setCurrentRoute] = useState<string>(
    window.location.pathname
  );

  // Router handler based on pathname
  const handleRouteChange = useCallback(
    async (pathname: string, currentUser?: User | null, isAuthDetermined = false, leave = false) => {
      setCurrentRoute(pathname);

      if (pathname.startsWith("/brief/")) {
        const id = pathname.replace(/^\/brief\//, "").split("/")[0];
        if (!id) {
          setView("not-found");
          return;
        }

        // If we already have this brief loaded in memory with matching id, keep it
        if (brief && briefId === id) {
          setView("result");
          return;
        }

        // This browser's own copy first, then the person's saved copy, then a shared one.
        const last = readLast();
        if (last?.id === id) {
          setBrief(last.brief); setProblemText(last.problem); setBriefId(id); setCopies({ shared: last.shared, saved: last.saved }); setView("result");
          return;
        }
        setView("fetching-brief");
        if (!isAuthDetermined) return;
        try {
          const found = await Promise.race([findBrief(id, currentUser ?? null), new Promise<never>((_, no) => setTimeout(() => no(new Error("slow")), 12000))]);
          if (found) { setBrief(found.brief); setProblemText(found.problem); setBriefId(id); setCopies({ shared: found.shared, saved: found.saved }); setView("result"); }
          else setView("not-found");
        } catch { setNotice("We could not reach our database. Check your connection, then refresh this page."); setView("not-found"); }
      } else if (pathname === "/dashboard") {
        if (!isAuthDetermined) {
          return;
        }
        if (currentUser) {
          setView("dashboard");
        } else {
          // If signed-out user tries to visit /dashboard, redirect to landing
          window.history.replaceState({}, "", "/");
          setCurrentRoute("/");
          setView("landing");
        }
      } else if (pathname === "/app" || pathname === "/tool") {
        if (leave || (view !== "loading" && view !== "result")) {
          setView("workspace");
        }
      } else {
        // Default "/" -> Landing Page
        if (leave || (view !== "loading" && view !== "result")) {
          setView("landing");
        }
      }
    },
    [brief, briefId, view]
  );

  // Listen for sign-in once. Listening again on every view change made a missing brief load over and over.
  const route = useRef(handleRouteChange);
  route.current = handleRouteChange;
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
      route.current(window.location.pathname, currentUser, true);
    });

    return () => unsubscribe();
  }, []);

  // Arriving from the map: /app?explore=water fills the box with that problem. The visitor still presses the button.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("explore");
    if (!id) return;
    let on = true;
    fetch(DATA_URL)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        const p = d.problems.find((x: Problem) => x.id === id);
        if (on && p) setProblemText((t) => t || problemPrompt(p));
      })
      .catch(() => {});
    return () => { on = false; };
  }, []);

  // Signed in with a brief on screen that only lives in this browser: add it to their list, so signing in never loses work.
  useEffect(() => {
    const last = readLast();
    if (!user || view !== "result" || !brief || !briefId || last?.id !== briefId || last.saved) return;
    let on = true;
    saveToJourney(user, briefId, problemText, brief)
      .then(() => { keepLast({ ...last, saved: true }); if (on) setCopies((c) => ({ ...c, saved: true })); })
      .catch(() => { if (on) setNotice("We could not save this brief to your list. It is still in this browser. Refresh the page to try again."); });
    return () => { on = false; };
  }, [user, view, briefId]);

  useEffect(() => { if (!notice) return; const t = setTimeout(() => setNotice(null), 9000); return () => clearTimeout(t); }, [notice]);

  const handleShare = async () => {
    if (!brief || !briefId) return;
    if (!copies.shared) {
      await Promise.race([shareBrief(briefId, problemText, brief, user), new Promise((_, no) => setTimeout(() => no(new Error("slow")), 9000))]);
      const last = readLast(); if (last?.id === briefId) keepLast({ ...last, shared: true });
      setCopies((c) => ({ ...c, shared: true }));
    }
  };

  // Handle browser back / forward navigation
  useEffect(() => {
    const onPopState = () => {
      handleRouteChange(window.location.pathname, user, !authLoading, true);
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [handleRouteChange, user, authLoading]);

  // Navigate helper
  const navigateTo = (path: string) => {
    window.history.pushState({}, "", path);
    handleRouteChange(path, user, !authLoading, true);
    window.scrollTo(0, 0);
  };

  const handleGenerateBrief = async (problemInput: string) => {
    setProblemText(problemInput);
    setIsLoading(true);
    setErrorMessage(null);
    setView("loading");

    try {
      const response = await fetch("/api/generate-brief", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ problem: problemInput, adult: true }),
      });

      const data: GenerateBriefResponse = await response.json().catch(() => ({}));
      const made = shapeBrief(data.brief);
      if (!response.ok || !made) throw new Error(data.error || "The brief did not arrive. Your words are still in the box. Please try again.");

      setSuggestions(typeof data.suggestions === "string" ? data.suggestions : "");
      const id = newBriefId();
      keepLast({ id, problem: problemInput, brief: made, shared: false, saved: false });
      setBrief(made); setBriefId(id); setCopies({ shared: false, saved: false });
      window.history.pushState({}, "", `/brief/${id}`);
      setCurrentRoute(`/brief/${id}`);
      window.scrollTo(0, 0);
      setView("result");
    } catch (err: unknown) {
      const msg = err instanceof TypeError ? "We could not reach the server. Check your connection. Your words are still in the box." : err instanceof Error ? err.message : "Something went wrong. Please try again.";
      setErrorMessage(msg);
      setView("workspace");
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    navigateTo("/app");
    setBrief(null);
    setBriefId(null);
    setSuggestions("");
    setProblemText("");
    setErrorMessage(null);
    setView("workspace");
  };

  const handleRefine = (problemToRefine: string) => {
    navigateTo("/app");
    setProblemText(problemToRefine);
    setErrorMessage(null);
    setView("workspace");
  };

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      setNotice(signInProblem(err));
    }
  };

  const handleSignOut = async () => {
    try {
      await logOut();
      if (currentRoute === "/dashboard") {
        navigateTo("/");
      }
    } catch (err) {
      console.error("Sign out failed:", err);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--void)] text-[var(--ink)] antialiased relative selection:bg-[#9FE3C2]/20 selection:text-[#9FE3C2]">
      {notice && <div role="alert" className="notice"><p>{notice}</p><button onClick={() => setNotice(null)}>Close</button></div>}
      {view !== "landing" && <>
      {/* Background ambient field across the whole app */}
      <div className="field" aria-hidden="true">
        <div className="orb orb-a" />
        <div className="orb orb-b" />
        <div className="orb orb-c" />
        <div className="grid-veil" />
      </div>

      <div className="grain" aria-hidden="true">
        <svg xmlns="http://www.w3.org/2000/svg">
          <filter id="app-gr">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.82"
              numOctaves="3"
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#app-gr)" />
        </svg>
      </div>
      </>}

      {/* When on the landing page view, render LandingPage with its dedicated floating pill nav */}
      {view === "landing" ? (
        <LandingPage
          onGetStarted={() => {
            navigateTo("/app");
            setView("workspace");
          }}
          user={user}
          authLoading={authLoading}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onNavigateDashboard={() => navigateTo("/dashboard")}
        />
      ) : (
        /* When in workspace, result, dashboard, or loading views, render Header + Content + Footer */
        <div className="relative z-10 flex flex-col min-h-screen">
          <Header
            onReset={handleReset}
            showReset={view === "result"}
            user={user}
            authLoading={authLoading}
            currentRoute={currentRoute}
            onNavigateHome={() => navigateTo("/")}
            onNavigateDashboard={() => navigateTo("/dashboard")}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
          />

          <main className="flex-1 flex flex-col justify-start">
            {view === "workspace" && (
              <LandingHero
                key={problemText}
                onSubmit={handleGenerateBrief}
                isLoading={isLoading}
                initialValue={problemText}
                errorMessage={errorMessage}
              />
            )}

            {view === "loading" && <LoadingState problemPrompt={problemText} />}

            {view === "fetching-brief" && (
              <div className="py-24 flex flex-col items-center justify-center gap-4 text-center">
                <div className="w-8 h-8 border-2 border-[var(--foam)] border-t-transparent rounded-full animate-spin" />
                <p className="font-mono text-xs uppercase tracking-wider text-[var(--mute)]">
                  Opening the brief
                </p>
              </div>
            )}

            {view === "not-found" && (
              <div
                id="brief-not-found-state"
                className="bezel max-w-md mx-auto my-24 text-center"
              >
                <div className="core p-8 space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-white/5 border border-[var(--hair)] text-zinc-400 flex items-center justify-center mx-auto">
                    <Compass className="w-6 h-6 text-[var(--foam)]" />
                  </div>
                  <h2 className="text-xl font-display font-medium text-[var(--ink)]">
                    We cannot open this brief
                  </h2>
                  <p className="text-sm text-[var(--mute)] font-light leading-relaxed">
                    It may be private, or it may have been deleted. If a friend sent it, ask them to press Share and send the new link.
                  </p>
                  <div className="pt-2">
                    <button
                      id="btn-not-found-return-home"
                      onClick={() => navigateTo("/")}
                      className="btn btn-primary text-xs"
                    >
                      <span>Go to the home page</span>
                      <span className="pip">
                        <svg viewBox="0 0 24 24">
                          <path d="M6 18 18 6M9 6h9v9" />
                        </svg>
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {view === "result" && brief && (
              <BriefView
                brief={brief}
                originalProblem={problemText}
                briefId={briefId || undefined}
                suggestions={suggestions}
                shared={copies.shared}
                saved={copies.saved}
                signedIn={!!user}
                onShare={handleShare}
                onSignIn={handleSignIn}
                onReset={handleReset}
                onRefine={handleRefine}
              />
            )}

            {view === "dashboard" && user && (
              <Dashboard
                user={user}
                onNavigateHome={() => {
                  navigateTo("/app");
                  setView("workspace");
                }}
                onSelectBrief={(selectedId) => navigateTo(`/brief/${selectedId}`)}
              />
            )}
          </main>

          <Footer />
        </div>
      )}
    </div>
  );
}
