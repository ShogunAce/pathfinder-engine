/** Carries a problem from the map to the brief builder. The link holds only the problem's id, and the words come from the checked data file, so a link can never put someone else's text in the box. */
import { people } from "./format";
import type { Problem } from "./schema";
export const moveLink = (id: string) => `/app?explore=${id}`;
export const problemPrompt = (p: Pick<Problem, "name" | "definition" | "people" | "unit" | "peopleYear">) =>
  `${p.name}. ${p.definition} That is about ${people(p.people)} ${p.unit} (${p.peopleYear}). I want to help and I do not have special training. Where do I start?`;
