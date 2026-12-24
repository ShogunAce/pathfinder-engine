import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Dataset } from "./lib/schema";
import { DATA_URL, PAGES } from "./lib/site";
import { track } from "./lib/track";
import { ChartPage } from "./pages/ChartPage";
import { ComparePage } from "./pages/ComparePage";
import { MissionsPage } from "./pages/MissionsPage";
import { PickPage } from "./pages/PickPage";
import { PrivacyPage } from "./pages/PrivacyPage";
import { ClimatePage, CountryPage } from "./pages/CountryPage";
import { ProjectsPage } from "./pages/ProjectsPage";
import { ProblemPage } from "./pages/ProblemPage";
import { SourcesPage } from "./pages/SourcesPage";
import { ReviewPage, WallPage } from "./pages/WallPage";
import { Nav } from "./panels/Chrome";
import { Loader } from "./panels/Loader";
import { isProblem } from "./panels/Ui";

const MapPage = lazy(() => import("./scene/MapPage"));
const CapturePage = lazy(() => import("./scene/CapturePage"));

const KNOWN = [...PAGES.map(([k]) => k as string), "sources", "climate", "pick", "privacy", "review"];
const fromHash = () => { const h = location.hash.slice(1).split("/")[0]; return KNOWN.includes(h) || isProblem(h) ? h : h ? "lost" : "map"; };
const linkedCountry = () => /^#country\/([A-Z]{3})$/.exec(location.hash)?.[1] ?? "";
const isCapture = () => new URLSearchParams(location.search).get("capture") === "1" || location.hash === "#capture";
const go = (h: string) => { location.hash = h; };
const TITLES: Record<string, string> = { map: "Map", country: "Your country", climate: "Climate", projects: "Take action", chart: "Numbers", compare: "Compare", missions: "Missions", wall: "Wall", sources: "Sources", pick: "Pick one", privacy: "Privacy", review: "Review", lost: "Page not found" };

export function hasWebGL(): boolean {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") ?? c.getContext("webgl")); } catch { return false; }
}
class Guard extends Component<{ fallback: ReactNode; children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? this.props.fallback : this.props.children; }
}

export function App() {
  const [data, setData] = useState<Dataset | null>(null), [error, setError] = useState(false);
  const [page, setPage] = useState(fromHash), [capture, setCapture] = useState(isCapture), [linked, setLinked] = useState(linkedCountry);
  const [compare, setCompare] = useState<string[]>(["water", "sanitation"]), [pick, setPick] = useState<string | null>(null);
  const webgl = useMemo(hasWebGL, []), first = useRef(true);
  const load = useCallback(() => { setError(false); fetch(DATA_URL).then((r) => (r.ok ? r.json() : Promise.reject())).then(setData).catch(() => setError(true)); }, []);

  useEffect(() => {
    track("page_view"); load();
    const onHash = () => { setPage(fromHash()); setLinked(linkedCountry()); setCapture(isCapture()); };
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, []);
  const problem = data?.problems.find((p) => p.id === page);
  useEffect(() => {
    const t = problem?.name ?? TITLES[page];
    document.title = t ? `${t} | Pathfinder Engine` : "Pathfinder Engine";
    if (problem) track("pillar_opened", problem.id);
    if (first.current) { if (data) first.current = false; return; }
    scrollTo(0, 0);
    // Tells screen readers and keyboards that the page changed.
    requestAnimationFrame(() => document.querySelector<HTMLElement>("main")?.focus({ preventScroll: true }));
  }, [page, data]);

  if (error) return <main className="page narrow"><h1>The data did not load</h1><p className="lede">Check your connection, then try again.</p><button className="quiet" onClick={load}>Try again</button></main>;
  if (!data) return <Loader />;
  const openProblem = (id: string) => go(id);
  const flat = <ChartPage data={data} onOpen={openProblem} noWebgl />;
  if (capture) return webgl ? <Suspense fallback={<Loader />}><CapturePage data={data} /></Suspense> : flat;
  const choose = (id: string) => { setPick(id); go("pick"); };
  const addCompare = (id: string) => { setCompare((c) => (c.includes(id) ? c : [...c.slice(-2), id])); go("compare"); };

  return (
    <div className={`app at-${page}`}>
      <Nav here={page} />
      {page === "map" && (webgl ? <Guard fallback={flat}><Suspense fallback={<Loader />}><MapPage data={data} onPick={choose} onCompare={addCompare} /></Suspense></Guard> : flat)}
      {problem && <ProblemPage key={problem.id} p={problem} data={data} onPick={() => choose(problem.id)} onCompare={() => addCompare(problem.id)} />}
      {page === "projects" && <ProjectsPage />}
      {page === "country" && <CountryPage linked={linked} />}
      {page === "climate" && <ClimatePage />}
      {page === "chart" && <ChartPage data={data} onOpen={openProblem} />}
      {page === "compare" && <ComparePage data={data} ids={compare} setIds={setCompare} onOpen={openProblem} />}
      {page === "missions" && <MissionsPage data={data} />}
      {page === "wall" && <WallPage data={data} />}
      {page === "pick" && <PickPage data={data} chosen={pick} setChosen={setPick} />}
      {page === "sources" && <SourcesPage data={data} />}
      {page === "privacy" && <PrivacyPage />}
      {page === "review" && <ReviewPage data={data} />}
      {page === "lost" && <main tabIndex={-1} className="page narrow"><h1>This page is not on the map</h1><p className="lede">The link may be old or mistyped.</p><p><a href="#map">Open the map</a></p></main>}
    </div>
  );
}
