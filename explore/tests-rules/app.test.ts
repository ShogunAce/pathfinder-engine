// Attacks on Pathfinder's own database rules (../firestore.rules), not the wall's.
import { readFileSync } from "node:fs";
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, Timestamp, updateDoc } from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

let env: RulesTestEnvironment;
beforeAll(async () => { env = await initializeTestEnvironment({ projectId: "demo-app", firestore: { rules: readFileSync("../firestore.rules", "utf8"), host: "127.0.0.1", port: 8787 } }); });
afterAll(() => env.cleanup());
beforeEach(() => env.clearFirestore());
const as = (uid: string) => env.authenticatedContext(uid).firestore(), out = () => env.unauthenticatedContext().firestore();
const brief = { problem_reframed: { summary: "s", sub_problems: ["a"] }, landscape: { summary: "s", key_players: [] }, gaps: { summary: "s", openings: [] }, pathways: [], first_move: { action: "a", why: "w", time_estimate: "1h" } };
const shared = (x = {}) => ({ originalProblem: "Water", brief, userId: null as string | null, createdAt: serverTimestamp(), ...x });
const mine = (x = {}) => ({ briefId: "b1", originalProblem: "Water", brief, createdAt: serverTimestamp(), pathwayStatuses: { "0": "Interested" }, ...x });

describe("shared briefs", () => {
  it("can be made by a visitor and opened by link", async () => { await assertSucceeds(setDoc(doc(out(), "briefs/b1"), shared())); await assertSucceeds(getDoc(doc(as("x"), "briefs/b1"))); });
  it("can never be listed", async () => { await assertFails(getDocs(collection(out(), "briefs"))); await assertFails(getDocs(collection(as("a"), "briefs"))); });
  it("cannot be published in someone else's name", async () => { await assertFails(setDoc(doc(as("a"), "briefs/b1"), shared({ userId: "b" }))); await assertFails(setDoc(doc(out(), "briefs/b1"), shared({ userId: "b" }))); });
  it("cannot be changed, and only the owner can delete", async () => {
    await assertSucceeds(setDoc(doc(as("a"), "briefs/b1"), shared({ userId: "a" })));
    await assertFails(updateDoc(doc(as("a"), "briefs/b1"), { originalProblem: "x" })); await assertFails(setDoc(doc(as("b"), "briefs/b1"), shared()));
    await assertFails(deleteDoc(doc(as("b"), "briefs/b1"))); await assertFails(deleteDoc(doc(out(), "briefs/b1"))); await assertSucceeds(deleteDoc(doc(as("a"), "briefs/b1")));
  });
  it("refuses junk", async () => {
    for (const x of [{ extra: 1 }, { brief: {} }, { brief: "hi" }, { brief: { ...brief, extra: "x" } }, { brief: { ...brief, pathways: Array(11).fill({}) } }, { originalProblem: "" }, { originalProblem: "x".repeat(5001) }, { createdAt: Timestamp.fromMillis(0) }])
      await assertFails(setDoc(doc(out(), "briefs/b2"), shared(x)));
  });
});
describe("a person's own briefs", () => {
  it("are theirs alone", async () => {
    await assertSucceeds(setDoc(doc(as("a"), "users/a/userBriefs/b1"), mine()));
    for (const db of [as("b"), out()]) { await assertFails(getDoc(doc(db, "users/a/userBriefs/b1"))); await assertFails(getDocs(collection(db, "users/a/userBriefs"))); await assertFails(setDoc(doc(db, "users/a/userBriefs/b2"), mine({ briefId: "b2" }))); await assertFails(deleteDoc(doc(db, "users/a/userBriefs/b1"))); }
    await assertSucceeds(updateDoc(doc(as("a"), "users/a/userBriefs/b1"), { pathwayStatuses: { "0": "Active" } }));
    await assertSucceeds(deleteDoc(doc(as("a"), "users/a/userBriefs/b1")));
  });
  it("refuse bad fields and hidden edits", async () => {
    for (const x of [{ briefId: "other" }, { pathwayStatuses: { "0": "Admin" } }, { extra: true }, { brief: null }]) await assertFails(setDoc(doc(as("a"), "users/a/userBriefs/b1"), mine(x)));
    await assertSucceeds(setDoc(doc(as("a"), "users/a/userBriefs/b1"), mine()));
    await assertFails(updateDoc(doc(as("a"), "users/a/userBriefs/b1"), { originalProblem: "x" }));
  });
});
it("nothing else is open", async () => { await assertFails(getDoc(doc(as("a"), "test/connection"))); await assertFails(setDoc(doc(as("a"), "users/a"), { admin: true })); });
