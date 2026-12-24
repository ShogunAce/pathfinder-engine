import { useState } from "react";
import { BRIEFS, brief, missionText } from "../lib/missions";
import type { Dataset } from "../lib/schema";
import { ThemeTag } from "../panels/Bits";
import { Footer } from "../panels/Chrome";
import { CopyButton, Rise, Skool } from "../panels/Ui";

export function MissionCard({ id, data, open: first = false }: { id: string; data: Dataset; open?: boolean }) {
  const [open, setOpen] = useState(first), m = brief(id).mission, p = data.problems.find((x) => x.id === id);
  if (!p) return null;
  return (
    <article className="mission">
      <div className="head"><div><ThemeTag theme={p.theme} /><h3>{m.name}</h3><p>{m.objective}</p></div><p className="xp"><b>{m.xp}</b> XP</p></div>
      {open ? <div className="body">
        <div><p>{m.why}</p><h4>You need</h4><ul className="plain">{m.tools.map((t) => <li key={t}>{t}</li>)}</ul><h4>Post back</h4><p>{m.proof}.</p><h4>Level up</h4><p>{m.levelUp}</p></div>
        <div><h4>Steps</h4><ol className="ask">{m.steps.map((s) => <li key={s}>{s}</li>)}</ol><h4>Starter prompt</h4><blockquote>{m.prompt}</blockquote></div>
        <div className="row"><CopyButton text={missionText(p.name, m)} done="Mission copied">Copy the whole mission</CopyButton><CopyButton text={m.prompt} done="Prompt copied">Copy the prompt</CopyButton>{first && <a href="#missions">All ten missions</a>}</div>
      </div> : <div className="row"><button className="quiet" onClick={() => setOpen(true)} aria-label={`Open mission: ${m.name}`}>Open mission</button><a href={`#${id}`}>About {p.short.toLowerCase().replace("hiv", "HIV")}</a></div>}
    </article>
  );
}
export function MissionsPage({ data }: { data: Dataset }) {
  return (
    <main tabIndex={-1} className="page">
      <h1>Ten missions, one for each problem</h1>
      <p className="lede">Each one fits in about an hour, uses free tools and ends with something you can show. Do one, then post your proof in the <Skool>Innovators of Tomorrow Skool</Skool>.</p>
      <div className="missions">{BRIEFS.map((b) => <Rise key={b.id}><MissionCard id={b.id} data={data} /></Rise>)}</div>
      <Footer />
    </main>
  );
}
