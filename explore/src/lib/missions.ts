import raw from "../missions.json";
export interface Mission { name: string; objective: string; why: string; tools: string[]; steps: string[]; proof: string; xp: number; levelUp: string; prompt: string }
export interface Brief { id: string; questions: string[]; mission: Mission }
export const BRIEFS = raw as Brief[];
export const brief = (id: string) => BRIEFS.find((b) => b.id === id)!;
export const missionText = (problem: string, m: Mission) => [
  `Mission: ${m.name} (${problem})`, m.objective, "", "Tools:", ...m.tools.map((t) => `- ${t}`), "", "Steps:", ...m.steps.map((s, i) => `${i + 1}. ${s}`), "", `Post back: ${m.proof}`, `Level up: ${m.levelUp}`, "", "Starter prompt:", m.prompt,
].join("\n");
