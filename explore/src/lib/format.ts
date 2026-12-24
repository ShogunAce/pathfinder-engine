import type { Problem, Theme } from "./schema";

/** Checked for color blindness on #070b14, every pair. Color always travels with a text label. */
export const THEMES: Record<Theme, { label: string; color: string }> = {
  water: { label: "Water", color: "#4c9dc9" },
  health: { label: "Health", color: "#dd4a68" },
  energy: { label: "Energy", color: "#ffd65c" },
  food: { label: "Food", color: "#f08a3c" },
  learning: { label: "Learning", color: "#8a63d2" },
  connection: { label: "Connection", color: "#8fe3d0" },
  income: { label: "Income", color: "#b9c3cf" },
};

export function people(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)} billion`;
  const m = n / 1e6;
  return `${m >= 100 ? Math.round(m) : m.toFixed(1)} million`;
}
export function money(n: number): string {
  return n >= 100 ? `$${Math.round(n)}` : `$${n.toFixed(2)}`;
}
export function bigMoney(n: number): string {
  return n >= 1e9 ? `$${(n / 1e9).toFixed(1)} billion` : `$${Math.round(n / 1e6)} million`;
}
/** Plain words for the change number. HIV's share can rise because treatment works, so it never says "worse". */
export function change(p: Pick<Problem, "id" | "change">): string {
  const v = p.change.perYear, a = Math.abs(v).toFixed(1);
  if (a === "0.0") return "No real change";
  if (v < 0) return `Improving ${a}% a year`;
  return p.id === "hiv" ? `Share rising ${a}% a year` : `Getting worse ${a}% a year`;
}
export const span = (a: number, b: number) => `${a} to ${b}`;
export const aidShort = (p: Problem) => (p.aid ? `${money(p.aid.perPerson)} a year each` : "No matching aid figure");

export function pickText(p: Problem, rating: number, idea: string): string {
  return [
    `My pick: ${p.name}`,
    `${people(p.people)} ${p.unit} (${p.peopleYear})`,
    p.aid ? `International aid: ${money(p.aid.perPerson)} per affected person a year (average ${span(p.aid.from, p.aid.to)}, ${p.aid.priceYear} dollars)` : "International aid: no matching figure",
    `Trend: ${change(p).toLowerCase()} (${span(p.change.from, p.change.to)})`,
    `How solvable does it look to me: ${rating} out of 5`,
    `My idea: ${idea.trim()}`,
    "From the Pathfinder Engine problem map, Innovators of Tomorrow",
  ].join("\n");
}
