import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  collection,
  serverTimestamp,
} from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";
import { shapeBrief } from "./brief.ts";
import type {
  InnovationBrief,
  PathwayStatus,
  SavedBriefDoc,
  UserBriefRecord,
} from "../types.ts";

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// Initialize Firestore with specific database ID (Critical requirement)
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

// Initialize Auth
export const auth = getAuth(app);

// Google Auth Provider
const googleProvider = new GoogleAuthProvider();

/** Plain words for a failed sign-in, or null when the person simply closed the window. */
export function signInProblem(err: unknown): string | null {
  const code = (err as { code?: string })?.code ?? "";
  if (/popup-closed|cancelled-popup|user-cancelled/.test(code)) return null;
  if (/popup-blocked/.test(code)) return "Your browser blocked the Google window. Allow pop-ups for this site, then try again.";
  if (/network/.test(code)) return "We could not reach Google. Check your connection, then try again.";
  if (/unauthorized-domain/.test(code)) return "Sign-in is not switched on for this address yet. Everything else works without it.";
  return "Sign-in did not work. Please try again. Everything else works without it.";
}
export const signInWithGoogle = async (): Promise<User> => (await signInWithPopup(auth, googleProvider)).user;
export const logOut = () => signOut(auth);

/** The last brief stays in this browser, so a refresh never loses it and nobody else can see it. */
export interface LocalBrief { id: string; problem: string; brief: InnovationBrief; shared: boolean; saved: boolean }
const LAST = "pathfinder-last-brief";
let memory: LocalBrief | null = null;
export function readLast(): LocalBrief | null {
  try { const v = JSON.parse(localStorage.getItem(LAST) ?? "null"), brief = shapeBrief(v?.brief); return brief && typeof v.id === "string" ? { id: v.id, problem: String(v.problem ?? ""), brief, shared: !!v.shared, saved: !!v.saved } : memory; } catch { return memory; }
}
export function keepLast(b: LocalBrief | null) { memory = b; try { if (b) localStorage.setItem(LAST, JSON.stringify(b)); else localStorage.removeItem(LAST); } catch { /* private mode: kept until the tab closes */ } }

export const newBriefId = () => doc(collection(db, "briefs")).id;

/** Makes a copy that anyone with the link can read. Runs only when the person presses Share. */
export async function shareBrief(id: string, originalProblem: string, brief: InnovationBrief, user: User | null): Promise<void> {
  await setDoc(doc(db, "briefs", id), { originalProblem, brief, userId: user ? user.uid : null, createdAt: serverTimestamp() });
}
/** Saves a private copy to the signed-in person's own list. */
export async function saveToJourney(user: User, briefId: string, originalProblem: string, brief: InnovationBrief): Promise<void> {
  const pathwayStatuses = Object.fromEntries(brief.pathways.map((_, i) => [String(i), "Interested" as PathwayStatus]));
  await setDoc(doc(db, "users", user.uid, "userBriefs", briefId), { briefId, originalProblem, brief, createdAt: serverTimestamp(), pathwayStatuses });
}
export interface FoundBrief { problem: string; brief: InnovationBrief; shared: boolean; saved: boolean }
export async function findBrief(id: string, user: User | null): Promise<FoundBrief | null> {
  const open = async (path: string[]) => { const s = await getDoc(doc(db, path[0], ...path.slice(1))); const d = s.data() as SavedBriefDoc | undefined, brief = shapeBrief(d?.brief); return d && brief ? { problem: String(d.originalProblem ?? "").slice(0, 5000), brief } : null; };
  const mine = user ? await open(["users", user.uid, "userBriefs", id]).catch(() => null) : null;
  const shared = await open(["briefs", id]);
  return mine ? { ...mine, shared: !!shared, saved: true } : shared ? { ...shared, shared: true, saved: false } : null;
}
export async function getUserBriefs(userId: string): Promise<UserBriefRecord[]> {
  const snap = await getDocs(collection(db, "users", userId, "userBriefs"));
  return snap.docs.flatMap((d) => { const v = d.data() as UserBriefRecord, brief = shapeBrief(v.brief); return brief ? [{ ...v, briefId: d.id, brief }] : []; }).sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
}
export const updateUserPathwayStatus = (userId: string, briefId: string, pathwayStatuses: Record<string, PathwayStatus>): Promise<void> =>
  updateDoc(doc(db, "users", userId, "userBriefs", briefId), { pathwayStatuses });
/** Removes the private copy, and the shared copy if this person made one. */
export async function deleteBrief(userId: string, briefId: string): Promise<void> {
  await deleteDoc(doc(db, "briefs", briefId)).catch(() => { /* it was never shared, or was shared before signing in */ });
  await deleteDoc(doc(db, "users", userId, "userBriefs", briefId));
}
