import { useCallback, useEffect, useState } from "react";
import { THEMES } from "../lib/format";
import type { Dataset } from "../lib/schema";
import type { WallPick } from "../lib/wall";
import { Footer } from "../panels/Chrome";
import { Go, Skool } from "../panels/Ui";

const wall = () => import("../lib/wall");
const when = (d: Date) => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });

export const Stars = ({ n }: { n: number }) => <span className="cells" role="img" aria-label={`Solvable: ${n} out of 5`}>{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= n ? "on" : ""} />)}</span>;

function Pick({ k, data, own, onRemove }: { k: WallPick; data: Dataset; own?: boolean; onRemove?(): void }) {
  const p = data.problems.find((x) => x.id === k.problem), [crew, setCrew] = useState<number | null>(null), [state, setState] = useState<"" | "busy" | "in" | "err">("");
  useEffect(() => { if (k.status === "shown") wall().then((w) => w.crewCount(k.key)).then(setCrew).catch(() => {}); }, [k.key]);
  const join = async () => { setState("busy"); try { await (await wall()).join(k.key); setState("in"); setCrew((c) => (c ?? 0) + 1); } catch { setState("err"); } };
  if (!p) return null;
  return (
    <li className="note-card">
      <a className="tag" href={`#${p.id}`}><i style={{ background: THEMES[p.theme].color }} />{p.name}</a>
      <p className="idea-text">{k.idea}</p>
      <div className="meta"><span>{k.name}, {when(k.at)}</span><Stars n={k.rating} /></div>
      {own ? <div className="row"><span className="state">{k.status === "pending" ? "Waiting for review" : k.status === "shown" ? "On the wall" : "Not shown"}</span><button className="quiet" onClick={onRemove}>Delete</button></div>
        : <div className="row"><button className="quiet" disabled={state === "busy" || state === "in"} onClick={join}>{state === "in" ? "You are in" : state === "busy" ? "Joining" : "I would work on this too"}</button>{!!crew && <span className="crew">{crew} {crew === 1 ? "person" : "people"} would join</span>}</div>}
      {state === "in" && <p className="hintline">Now say hello in the <Skool>Innovators of Tomorrow Skool</Skool> so {k.name} can find you.</p>}
      {state === "err" && <p className="hintline">That did not go through. You may have joined already.</p>}
    </li>
  );
}

export function WallPage({ data }: { data: Dataset }) {
  const [all, setAll] = useState<WallPick[] | null>(null), [mine, setMine] = useState<WallPick[]>([]), [bad, setBad] = useState(false), [only, setOnly] = useState("");
  const load = useCallback(async () => { setBad(false); setAll(null); try { const w = await wall(); const [a, m] = await Promise.all([w.shown(), w.mine()]); setAll(a); setMine(m); } catch { setBad(true); } }, []);
  useEffect(() => { load(); }, [load]);
  const counts = data.problems.map((p) => ({ p, n: (all ?? []).filter((k) => k.problem === p.id).length })).filter((c) => c.n), list = (all ?? []).filter((k) => !only || k.problem === only);
  return (
    <main tabIndex={-1} className="page">
      <h1>What people want to work on</h1>
      <p className="lede">Every pick here came from someone who looked at the map and chose. Find one you like and say you would join.</p>
      {mine.length > 0 && <section><h2>Your picks</h2><ul className="wall">{mine.map((k) => <Pick key={k.key} k={k} data={data} own onRemove={async () => { try { await (await wall()).remove(k.key); setMine((m) => m.filter((x) => x.key !== k.key)); setAll((a) => a && a.filter((x) => x.key !== k.key)); } catch { setBad(true); } }} />)}</ul></section>}
      {bad ? <div className="empty"><h2>The wall did not load</h2><p>Check your connection and try again. The map and the numbers still work without it.</p><button className="quiet" onClick={load}>Try again</button></div>
        : all === null ? <ul className="wall" aria-busy="true" aria-label="Loading picks">{[0, 1, 2].map((i) => <li key={i} className="note-card ghost"><i /><i /><i /></li>)}</ul>
        : all.length === 0 ? <div className="empty"><h2>The wall is empty. Yours could be the first pick.</h2><p>Choose a problem, rate it and write one idea. A person reads every pick before it shows here.</p><Go href="#pick">Pick one</Go></div>
        : <section>{counts.length > 1 && <div className="chips" role="group" aria-label="Filter picks"><button aria-pressed={!only} onClick={() => setOnly("")}>All {all.length}</button>{counts.map(({ p, n }) => <button key={p.id} aria-pressed={only === p.id} onClick={() => setOnly(only === p.id ? "" : p.id)}><i style={{ background: THEMES[p.theme].color }} />{p.short} {n}</button>)}</div>}
          <ul className="wall">{list.map((k) => <Pick key={k.key} k={k} data={data} />)}</ul></section>}
      <Footer />
    </main>
  );
}

/** Reached at #review. The database rules decide who can use it. This page only asks. */
export function ReviewPage({ data }: { data: Dataset }) {
  const [list, setList] = useState<WallPick[] | null>(null), [msg, setMsg] = useState("");
  const enter = async () => { setMsg(""); const w = await wall(); try { await w.signInReviewer(); } catch { setMsg("Sign-in did not finish. Google sign-in may not be switched on yet."); return; } try { setList(await w.pending()); } catch { setMsg("This account cannot review picks."); } };
  const act = async (k: WallPick, s: "shown" | "hidden") => { try { await (await wall()).setStatus(k.key, s); setList((l) => l!.filter((x) => x.key !== k.key)); } catch { setMsg("That change did not save. Try again."); } };
  return (
    <main tabIndex={-1} className="page"><h1>Review picks</h1>
      {msg && <p className="flag" role="alert">{msg}</p>}
      {!list ? <><p>For the site owner. Nothing shows on the wall until you approve it here.</p><Go onClick={enter}>Sign in with Google</Go></>
        : list.length === 0 ? <p>All caught up. No picks are waiting.</p>
        : <ul className="wall">{list.map((k) => <li key={k.key} className="note-card"><span className="tag">{data.problems.find((p) => p.id === k.problem)?.name}</span><p className="idea-text">{k.idea}</p><div className="meta"><span>{k.name}, {when(k.at)}</span><Stars n={k.rating} /></div><div className="row"><button className="quiet" onClick={() => act(k, "shown")}>Show on the wall</button><button className="quiet" onClick={() => act(k, "hidden")}>Keep hidden</button></div></li>)}</ul>}
    </main>
  );
}
