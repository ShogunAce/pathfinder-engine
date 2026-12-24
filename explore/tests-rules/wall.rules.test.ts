import { readFileSync } from "node:fs";
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { collection, deleteDoc, doc, getCountFromServer, getDoc, getDocs, query, serverTimestamp, setDoc, Timestamp, updateDoc, where } from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

let env: RulesTestEnvironment;
beforeAll(async () => { env = await initializeTestEnvironment({ projectId: "demo-wall", firestore: { rules: readFileSync("firestore.rules", "utf8"), host: "127.0.0.1", port: 8787 } }); });
afterAll(() => env.cleanup());
beforeEach(() => env.clearFirestore());

const as = (uid: string, t = {}) => env.authenticatedContext(uid, t).firestore();
const boss = () => as("boss", { email: "ancestraldiaspora@gmail.com", email_verified: true });
const pick = (uid: string, x = {}) => ({ uid, problem: "water", name: "Ada", rating: 4, idea: "Cheap sensors for village pumps", status: "pending", at: serverTimestamp(), ...x });
const seed = (status: string) => env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), "picks/a_water"), { ...pick("a"), status, at: Timestamp.now() }));

describe("wall rules", () => {
  it("lets a visitor post one pending pick", () => assertSucceeds(setDoc(doc(as("a"), "picks/a_water"), pick("a"))));
  it("blocks people who are not signed in", () => assertFails(setDoc(doc(env.unauthenticatedContext().firestore(), "picks/a_water"), pick("a"))));
  it("blocks self-approval, on create and on edit", async () => {
    await assertFails(setDoc(doc(as("a"), "picks/a_water"), pick("a", { status: "shown" })));
    await seed("pending");
    await assertFails(updateDoc(doc(as("a"), "picks/a_water"), { status: "shown" }));
  });
  it("sends an edited pick back to review", async () => { await seed("shown"); await assertFails(updateDoc(doc(as("a"), "picks/a_water"), { idea: "Something new and unreviewed" })); await assertSucceeds(setDoc(doc(as("a"), "picks/a_water"), pick("a", { idea: "Something new, back to review" }))); });
  it("blocks posing as someone else, extra copies and other people's picks", async () => {
    await assertFails(setDoc(doc(as("b"), "picks/a_water"), pick("a")));
    await assertFails(setDoc(doc(as("a"), "picks/a_water_2"), pick("a")));
    await seed("shown");
    await assertFails(setDoc(doc(as("b"), "picks/a_water"), pick("b")));
    await assertFails(deleteDoc(doc(as("b"), "picks/a_water")));
  });
  it("blocks bad fields", async () => {
    for (const x of [{ rating: 6 }, { rating: 2.5 }, { rating: "5" }, { name: "" }, { name: "x".repeat(31) }, { idea: "short" }, { idea: "x".repeat(401) }, { problem: "other" }, { extra: 1 }, { at: Timestamp.fromMillis(0) }])
      await assertFails(setDoc(doc(as("a"), "picks/a_water"), pick("a", x)));
  });
  it("hides pending picks from everyone but the author and reviewer", async () => {
    await seed("pending");
    await assertFails(getDoc(doc(as("b"), "picks/a_water")));
    await assertSucceeds(getDoc(doc(as("a"), "picks/a_water")));
    await assertSucceeds(getDoc(doc(boss(), "picks/a_water")));
    await assertFails(getDocs(collection(as("b"), "picks")));
    await assertFails(getDocs(query(collection(as("b"), "picks"), where("status", "==", "pending"))));
    await assertSucceeds(getDocs(query(collection(env.unauthenticatedContext().firestore(), "picks"), where("status", "==", "shown"))));
  });
  it("only the verified reviewer can show a pick, and cannot rewrite it", async () => {
    await seed("pending");
    await assertFails(updateDoc(doc(as("x", { email: "ancestraldiaspora@gmail.com", email_verified: false }), "picks/a_water"), { status: "shown" }));
    await assertFails(updateDoc(doc(as("x", { email: "someone@gmail.com", email_verified: true }), "picks/a_water"), { status: "shown" }));
    await assertFails(updateDoc(doc(boss(), "picks/a_water"), { idea: "Words the author never wrote" }));
    await assertSucceeds(updateDoc(doc(boss(), "picks/a_water"), { status: "shown" }));
  });
  it("lets each device join a visible pick once, and nothing more", async () => {
    await seed("pending");
    await assertFails(setDoc(doc(as("b"), "picks/a_water/crew/b"), { at: serverTimestamp() }));
    await seed("shown");
    await assertSucceeds(setDoc(doc(as("b"), "picks/a_water/crew/b"), { at: serverTimestamp() }));
    await assertFails(setDoc(doc(as("b"), "picks/a_water/crew/c"), { at: serverTimestamp() }));
    await assertFails(setDoc(doc(as("c"), "picks/a_water/crew/c"), { at: serverTimestamp(), note: "hi" }));
    await assertSucceeds(getCountFromServer(collection(env.unauthenticatedContext().firestore(), "picks/a_water/crew")));
  });
  it("keeps everything else closed", () => assertFails(setDoc(doc(as("a"), "other/x"), { a: 1 })));
  it("lets authors delete their own pick", async () => { await seed("shown"); await assertSucceeds(deleteDoc(doc(as("a"), "picks/a_water"))); });
});
