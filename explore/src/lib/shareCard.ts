import { change, money, people, THEMES } from "./format";
import type { Problem } from "./schema";

export async function drawShareCard(p: Problem, rating: number, idea: string): Promise<string> {
  const W = 1080, H = 1350, M = 84, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  const font = (s: number, w: number) => { g.font = `${w} ${s}px "Geist Variable", Arial, sans-serif`; };
  await document.fonts.load('700 40px "Geist Variable"');
  const wrap = (t: string, x: number, y: number, lh: number, max: number) => {
    let line = "", n = 0;
    const words = t.replace(/\s+/g, " ").trim().split(" ").flatMap((w) => (g.measureText(w).width > W - 2 * M ? w.match(/.{1,24}/g)! : [w]));
    for (let i = 0; i < words.length; i++) {
      const next = line ? `${line} ${words[i]}` : words[i];
      if (g.measureText(next).width > W - 2 * M) {
        if (n === max - 1) { g.fillText(`${line}...`, x, y); return y + lh; }
        g.fillText(line, x, y); y += lh; n++; line = words[i];
      } else line = next;
    }
    g.fillText(line, x, y);
    return y + lh;
  };
  g.fillStyle = "#05080f"; g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(W, 0, 0, W, 0, 900);
  glow.addColorStop(0, "rgba(76,157,201,.45)"); glow.addColorStop(1, "rgba(76,157,201,0)");
  g.fillStyle = glow; g.fillRect(0, 0, W, H);
  g.fillStyle = THEMES[p.theme].color; g.fillRect(M, 96, 26, 26);
  g.fillStyle = "#c3d2dd"; font(36, 500); g.fillText(`My pick, ${THEMES[p.theme].label.toLowerCase()}`, M + 44, 121);
  g.fillStyle = "#fff"; font(100, 700);
  let y = wrap(p.name, M, 246, 104, 2) + 24;
  for (const [big, small] of [
    [people(p.people), `${p.unit} (${p.peopleYear})`],
    [p.aid ? `${money(p.aid.perPerson)} a year` : "No matching aid figure", p.aid ? `international aid for each of them (${p.aid.from} to ${p.aid.to})` : "no aid category fits this problem"],
    [change(p), `share affected, ${p.change.from} to ${p.change.to}`],
  ]) {
    g.fillStyle = "#fff"; font(60, 700); g.fillText(big, M, y);
    g.fillStyle = "#a9bbc8"; font(32, 400); g.fillText(small, M, y + 46); y += 134;
  }
  g.fillStyle = "#c3d2dd"; font(34, 500); g.fillText("How solvable it looks to me", M, y + 14);
  for (let i = 0; i < 5; i++) { g.fillStyle = i < rating ? "#4c9dc9" : "#22303d"; g.fillRect(M + 520 + i * 72, y - 18, 58, 40); }
  g.fillStyle = "#fff"; font(42, 500); wrap(idea, M, y + 104, 54, 5);
  g.fillStyle = "#a9bbc8"; font(28, 400); g.fillText("Pathfinder Engine, Innovators of Tomorrow. Data: World Bank, OECD.", M, H - 60);
  return c.toDataURL("image/png");
}
