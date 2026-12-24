import { useEffect, useState } from "react";
import { contactProblem } from "../lib/clean";
import { pickText, THEMES } from "../lib/format";
import type { Dataset } from "../lib/schema";
import { drawShareCard } from "../lib/shareCard";
import { track } from "../lib/track";
import { Footer } from "../panels/Chrome";
import { Go, Skool } from "../panels/Ui";

const KEY = "psm-pick-draft";
type Draft = { id?: string; rating?: number; idea?: string; name?: string };
const load = (): Draft => { try { return JSON.parse(localStorage.getItem(KEY) ?? "{}"); } catch { return {}; } };
const WORDS = ["Very hard", "Hard", "Maybe", "Doable", "Very doable"];

export function PickPage({ data, chosen, setChosen }: { data: Dataset; chosen: string | null; setChosen(id: string): void }) {
  const [draft] = useState(load);
  const [rating, setRating] = useState(draft.rating ?? 0), [idea, setIdea] = useState(draft.idea ?? ""), [name, setName] = useState(draft.name ?? "");
  const [old, setOld] = useState(false), [tried, setTried] = useState(false), [copied, setCopied] = useState<"" | "ok" | "no">(""), [img, setImg] = useState("");
  const [sent, setSent] = useState<"" | "busy" | "ok" | "err">("");
  const id = chosen ?? draft.id ?? null, p = data.problems.find((x) => x.id === id);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify({ id, rating, idea, name })); } catch { /* a draft is a nicety */ } setCopied(""); setImg(""); setSent((s) => (s === "busy" ? s : "")); }, [id, rating, idea, name]);

  const short = idea.trim().length < 10, need = [!p && "choose a problem", !rating && "rate it", short && "write one idea"].filter(Boolean) as string[];
  const text = p && !need.length ? pickText(p, rating, idea) : "";
  const nameErr = !name.trim() ? "Add a first name or nickname." : contactProblem(name), ideaErr = contactProblem(idea), blocked = nameErr || ideaErr || (!old && "Confirm that you are 13 or older.");
  const copy = async () => { try { await navigator.clipboard.writeText(text); setCopied("ok"); track("pick_copied", id!); } catch { setCopied("no"); } };
  const send = async () => {
    setTried(true); if (blocked || !p) return;
    setSent("busy");
    try { await (await import("../lib/wall")).post({ problem: p.id, name, rating, idea }); setSent("ok"); } catch { setSent("err"); }
  };
  return (
    <main tabIndex={-1} className="page pickpage">
      <div className="form">
        <h1>Pick one worth working on</h1>
        <fieldset><legend>Which problem?</legend><div className="chips">{data.problems.map((x) => <button key={x.id} aria-pressed={x.id === id} onClick={() => setChosen(x.id)}><i style={{ background: THEMES[x.theme].color }} />{x.short}</button>)}</div></fieldset>
        <fieldset><legend>How solvable does this look?</legend><div className="rating">{WORDS.map((w, i) => <label key={w}><input type="radio" name="rating" checked={rating === i + 1} onChange={() => setRating(i + 1)} /><b>{i + 1}</b><span>{w}</span></label>)}</div></fieldset>
        <div className="field"><label htmlFor="idea">One idea, and why you picked this problem</label><textarea id="idea" rows={4} maxLength={400} value={idea} onChange={(e) => setIdea(e.target.value)} aria-describedby="left" /><p id="left" className="help">{400 - idea.length} characters left</p></div>
      </div>
      <div className="send">
        {need.length > 0 ? <div className="empty tight"><h2>Your pick will show here</h2><p>Still to do: {need.join(", ")}.</p></div> : <>
          <section className="tray"><h2>Share it in Skool</h2><pre className="preview">{text}</pre>
            <div className="row"><Go onClick={copy}>{copied === "ok" ? "Copied" : "Copy my pick"}</Go><button className="quiet" onClick={async () => setImg(await drawShareCard(p!, rating, idea))}>Make a share image</button></div>
            <p role="status" className="help">{copied === "ok" ? <>Now paste it into the <Skool>Innovators of Tomorrow Skool</Skool>.</> : copied === "no" ? "Your browser blocked copying. Select the text above and copy it by hand." : ""}</p>
            {img && <figure className="share"><img src={img} alt={`Share card: my pick is ${p!.name}`} /><figcaption>Press and hold, or right-click, to save the image.</figcaption></figure>}</section>
          <section className="tray"><h2>Put it on the wall</h2>
            {sent === "ok" ? <><p>Your pick is in. A person reads each one before it shows on the wall.</p><p><a href="#wall">See your pick and the wall</a></p></> : <>
              <p>Let other people find your idea and offer to join. No account needed.</p>
              <div className="field"><label htmlFor="name">First name or nickname</label><input id="name" maxLength={30} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={tried && !!nameErr} aria-describedby="ne" /><p id="ne" className="help err">{tried && nameErr}</p></div>
              <label className="check"><input type="checkbox" checked={old} onChange={(e) => setOld(e.target.checked)} /><span>I am 13 or older and I agree to the <a href="#privacy">wall rules</a></span></label>
              {tried && blocked && blocked !== nameErr && <p className="help err" role="alert">{blocked}</p>}
              {sent === "err" && <p className="help err" role="alert">It did not send. Check your connection and try again. Your draft is saved on this device.</p>}
              <button className="quiet" onClick={send} disabled={sent === "busy"}>{sent === "busy" ? "Sending" : "Send to the wall"}</button></>}</section>
        </>}
      </div>
      <Footer />
    </main>
  );
}
