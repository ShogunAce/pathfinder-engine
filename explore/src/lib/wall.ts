/** The shared wall. Loaded only when someone opens it. Visitors never sign up: each device gets an anonymous id. */
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInAnonymously, signInWithPopup, type User } from "firebase/auth";
import { collection, deleteDoc, doc, getCount, getDocs, getFirestore, limit, orderBy, query, serverTimestamp, setDoc, Timestamp, updateDoc, where } from "firebase/firestore/lite";

// A Firebase web config is public by design. The rules in firestore.rules are what protect the data.
const app = initializeApp({ apiKey: "AIzaSyA200EPgOO_HrxuMnTWGko09alvZAahdPk", authDomain: "problem-solver-map.firebaseapp.com", projectId: "problem-solver-map", appId: "1:685673700539:web:fd8f43ff06eced55711d9e" });
const auth = getAuth(app), db = getFirestore(app), picks = collection(db, "picks");

export interface WallPick { key: string; uid: string; problem: string; name: string; rating: number; idea: string; status: "pending" | "shown" | "hidden"; at: Date }
const read = async (...parts: Parameters<typeof query> extends [unknown, ...infer R] ? R : never): Promise<WallPick[]> =>
  (await getDocs(query(picks, ...parts))).docs.map((d) => { const v = d.data(); return { ...v, key: d.id, at: (v.at as Timestamp).toDate() } as WallPick; });

const ready = new Promise<User | null>((ok) => { const stop = onAuthStateChanged(auth, (u) => { stop(); ok(u); }); });
export async function me(create = false): Promise<User | null> {
  await ready;
  return auth.currentUser ?? (create ? (await signInAnonymously(auth)).user : null);
}
export const shown = () => read(where("status", "==", "shown"), orderBy("at", "desc"), limit(60));
export async function mine() { const u = await me(); return u ? read(where("uid", "==", u.uid)) : []; }
export async function post(p: { problem: string; name: string; rating: number; idea: string }) {
  const u = (await me(true))!;
  await setDoc(doc(picks, `${u.uid}_${p.problem}`), { uid: u.uid, problem: p.problem, name: p.name.trim(), rating: p.rating, idea: p.idea.trim(), status: "pending", at: serverTimestamp() });
}
export const remove = (key: string) => deleteDoc(doc(picks, key));
export const crewCount = async (key: string) => (await getCount(collection(picks, key, "crew"))).data().count;
export async function join(key: string) { const u = (await me(true))!; await setDoc(doc(picks, key, "crew", u.uid), { at: serverTimestamp() }); }

// Reviewer only. The rules refuse everyone else, whatever this page shows.
export const signInReviewer = () => signInWithPopup(auth, new GoogleAuthProvider());
export const pending = () => read(where("status", "==", "pending"), orderBy("at", "desc"), limit(100));
export const setStatus = (key: string, status: "shown" | "hidden") => updateDoc(doc(picks, key), { status });
