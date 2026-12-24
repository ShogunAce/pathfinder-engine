import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import type { OrbitControls as Controls } from "three-stdlib";
import { THEMES } from "../lib/format";
import { AID, CHANGE, FLOOR, floorX, floorZ, HEIGHT_TICKS, heightPos } from "../lib/scales";
import type { Problem, Theme } from "../lib/schema";
import { Earth } from "./Earth";

const { w: W, d: D, h: H } = FLOOR;
const SHELF = { x: -W / 2 - 2.1, z: 2.7 };
export const place = (p: Problem): [number, number] => (p.aid ? [floorX(p.aid.perPerson), floorZ(p.change.perYear)] : [SHELF.x, SHELF.z]);

const ORDER = ["corner", "shelf", "axis", "tick"];
export type Anchor = { id: string; at: [number, number, number]; text: string; kind: "tick" | "axis" | "corner" | "shelf" };
/** Listed by importance: a later label hides when it would touch an earlier one. */
export const anchors = (log: boolean): Anchor[] => ([
  ...AID.ticks.map((t) => ({ id: `a${t}`, at: [floorX(t), 0, D / 2 + 0.45] as [number, number, number], text: `$${t}`, kind: "tick" as const })),
  { id: "ax", at: [0, 0, D / 2 + 1.35], text: "Right: less aid per person", kind: "axis" },
  ...CHANGE.ticks.filter((t) => t !== 0).map((t) => ({ id: `c${t}`, at: [-W / 2 - 0.5, 0, floorZ(t)] as [number, number, number], text: `${t}%`, kind: "tick" as const })),
  { id: "c0", at: [-W / 2 - 0.9, 0, floorZ(0)], text: "No change", kind: "tick" },
  { id: "cz", at: [W / 2 + 2.4, 0, -D / 2 + 0.6], text: "Back: slower progress", kind: "axis" },
  ...(log ? HEIGHT_TICKS.log : HEIGHT_TICKS.linear).map((t) => ({ id: `h${t}`, at: [-W / 2 - 0.35, heightPos(t, log) * H, -D / 2] as [number, number, number], text: t >= 1e9 ? `${t / 1e9} billion` : `${t / 1e6} million`, kind: "tick" as const })),
  { id: "corner", at: [W / 2 + 2.6, 0, -D / 2], text: "Look here first", kind: "corner" },
  { id: "shelf", at: [SHELF.x, 0, SHELF.z + 1.35], text: "No matching aid figure", kind: "shelf" },
] as Anchor[]).sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));

function Floor({ log, shelf }: { log: boolean; shelf: boolean }) {
  const lines = useMemo(() => {
    const v: number[] = [];
    for (const t of AID.ticks) v.push(floorX(t), 0, -D / 2, floorX(t), 0, D / 2);
    for (const t of CHANGE.ticks) if (t) v.push(-W / 2, 0, floorZ(t), W / 2, 0, floorZ(t));
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((p, i, all) => [p, all[(i + 1) % 4]])) v.push((a[0] * W) / 2, 0, (a[1] * D) / 2, (b[0] * W) / 2, 0, (b[1] * D) / 2);
    return new Float32Array(v);
  }, []);
  const wall = useMemo(() => {
    const v: number[] = [-W / 2, 0, -D / 2, -W / 2, H, -D / 2];
    for (const t of log ? HEIGHT_TICKS.log : HEIGHT_TICKS.linear) { const y = heightPos(t, log) * H; v.push(-W / 2, y, -D / 2, W / 2, y, -D / 2); }
    return new Float32Array(v);
  }, [log]);
  const glow = useMemo(() => {
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const g = c.getContext("2d")!, r = g.createRadialGradient(256, 0, 0, 256, 0, 256);
    r.addColorStop(0, "rgba(76,157,201,.85)"); r.addColorStop(0.55, "rgba(76,157,201,.28)"); r.addColorStop(1, "rgba(76,157,201,0)");
    g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }, []);
  const zero = useMemo(() => new Float32Array([-W / 2, 0.012, floorZ(0), W / 2, 0.012, floorZ(0)]), []);
  return (
    <group>
      <mesh position-y={-0.19}><boxGeometry args={[W + 0.7, 0.32, D + 0.7]} /><meshStandardMaterial color="#1c2937" metalness={0.5} roughness={0.55} /></mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.02}><planeGeometry args={[W, D]} /><meshBasicMaterial color="#080f18" /></mesh>
      <mesh rotation-x={-Math.PI / 2} position={[W / 2 - 2.9, 0.004, -D / 2 + 2.6]}><planeGeometry args={[5.8, 5.2]} /><meshBasicMaterial map={glow} transparent depthWrite={false} /></mesh>
      <lineSegments><bufferGeometry><bufferAttribute attach="attributes-position" args={[lines, 3]} /></bufferGeometry><lineBasicMaterial color="#2b4053" /></lineSegments>
      <lineSegments key={String(log)}><bufferGeometry><bufferAttribute attach="attributes-position" args={[wall, 3]} /></bufferGeometry><lineBasicMaterial color="#22354a" /></lineSegments>
      <lineSegments><bufferGeometry><bufferAttribute attach="attributes-position" args={[zero, 3]} /></bufferGeometry><lineBasicMaterial color="#a9bbc8" /></lineSegments>
      {shelf && <mesh position={[SHELF.x, -0.1, SHELF.z]}><boxGeometry args={[2, 0.16, 2]} /><meshStandardMaterial color="#1a2836" roughness={0.9} /></mesh>}
    </group>
  );
}

function Stars() {
  const pos = useMemo(() => {
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    return new Float32Array(Array.from({ length: 500 }, () => { const t = rnd() * 6.283, y = rnd() * 1.1 - 0.35, r = Math.sqrt(Math.max(0, 1 - y * y)); return [300 * r * Math.cos(t), 300 * y, 300 * r * Math.sin(t)]; }).flat());
  }, []);
  return <points><bufferGeometry><bufferAttribute attach="attributes-position" args={[pos, 3]} /></bufferGeometry><pointsMaterial color="#9fc3da" size={1.4} sizeAttenuation={false} transparent opacity={0.6} /></points>;
}

/** A person-sized figure so the pillars feel big. It is not a data scale. */
function Astronaut() {
  const suit = <meshStandardMaterial color="#eef4f8" roughness={0.7} />;
  return (
    <group position={[-1.2, 0, 3.55]} rotation-y={2.5} scale={0.62}>
      {[-0.13, 0.13].map((x) => <mesh key={x} position={[x, 0.22, 0]}><capsuleGeometry args={[0.1, 0.24, 4, 10]} />{suit}</mesh>)}
      <mesh position={[0, 0.66, 0]}><capsuleGeometry args={[0.23, 0.22, 4, 14]} />{suit}</mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.31, 0.62, 0.02]} rotation-z={s * 0.3}><capsuleGeometry args={[0.08, 0.28, 4, 10]} />{suit}</mesh>)}
      <mesh position={[0, 0.7, -0.26]}><boxGeometry args={[0.4, 0.46, 0.18]} /><meshStandardMaterial color="#33506a" /></mesh>
      <mesh position={[0, 1.18, 0]}><sphereGeometry args={[0.27, 20, 16]} />{suit}</mesh>
      <mesh position={[0, 1.18, 0.09]} scale={[1, 0.75, 0.85]}><sphereGeometry args={[0.23, 20, 16]} /><meshStandardMaterial color="#0c1a28" roughness={0.15} metalness={0.5} /></mesh>
    </group>
  );
}

let shadeTexture: THREE.Texture | null = null;
/** Darker at the foot, full color at the top, so the height you should read is the brightest part. */
function gradient(): THREE.Texture {
  if (shadeTexture) return shadeTexture;
  const c = document.createElement("canvas"); c.width = 4; c.height = 128;
  const g = c.getContext("2d")!, l = g.createLinearGradient(0, 0, 0, 128);
  l.addColorStop(0, "#fff"); l.addColorStop(0.45, "#c4c4c4"); l.addColorStop(1, "#5a5a5a"); g.fillStyle = l; g.fillRect(0, 0, 4, 128);
  shadeTexture = new THREE.CanvasTexture(c); shadeTexture.colorSpace = THREE.SRGBColorSpace;
  return shadeTexture;
}

function Pillar({ p, log, dim, active, onOpen }: { p: Problem; log: boolean; dim: boolean; active: boolean; onOpen?(id: string): void }) {
  const body = useRef<THREE.Group>(null), cap = useRef<THREE.Mesh>(null), shade = useMemo(gradient, []), invalidate = useThree((s) => s.invalidate);
  const target = Math.max(0.02, heightPos(p.people, log) * H), [x, z] = place(p), color = THEMES[p.theme].color;
  useEffect(() => invalidate(), [target, dim, active]);
  useFrame((_, dt) => {
    const g = body.current!, d = target - g.scale.y;
    if (Math.abs(d) > 0.002) { g.scale.y += d * Math.min(1, dt * 7); invalidate(); } else g.scale.y = target;
    if (cap.current) cap.current.position.y = g.scale.y;
  });
  const tap = onOpen && !dim ? { onClick: (e: { stopPropagation(): void; delta: number }) => { e.stopPropagation(); if (e.delta < 6) onOpen(p.id); }, onPointerOver: () => { document.body.style.cursor = "pointer"; }, onPointerOut: () => { document.body.style.cursor = ""; } } : {};
  const o = dim ? 0.12 : 1;
  return (
    <group position={[x, 0, z]}>
      <group ref={body} scale-y={target}>
        <mesh position-y={0.5}><boxGeometry args={[0.62, 1, 0.62]} /><meshStandardMaterial key={String(dim)} color={color} map={shade} emissive={color} emissiveMap={shade} emissiveIntensity={active ? 0.55 : 0.2} roughness={0.42} metalness={0.12} transparent={dim} opacity={o} /></mesh>
      </group>
      <mesh ref={cap} position-y={target}><boxGeometry args={[0.66, 0.05, 0.66]} /><meshStandardMaterial key={String(dim)} color={color} emissive={color} emissiveIntensity={active ? 0.8 : 0.28} roughness={0.3} transparent={dim} opacity={o} /></mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.008}><ringGeometry args={[0.5, active ? 0.62 : 0.54, 40]} /><meshBasicMaterial key={String(dim)} color={active ? "#ffffff" : color} transparent opacity={dim ? 0.12 : 0.9} depthWrite={false} /></mesh>
      <mesh {...tap} position-y={Math.max(0.5, target / 2)}><boxGeometry args={[0.95, Math.max(1, target), 0.95]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
    </group>
  );
}

/** Moves the HTML labels to match the 3D points, and lifts any that would overlap. */
function LabelSync({ layer, items, log, fixed, clip }: { layer: RefObject<HTMLDivElement | null>; items: Problem[]; log: boolean; fixed: Anchor[]; clip: boolean }) {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    const el = layer.current; if (!el) return;
    const put = (at: [number, number, number]) => { v.set(...at).project(camera); return { x: ((v.x + 1) / 2) * size.width, y: ((1 - v.y) / 2) * size.height, z: v.z }; };
    const boxes: { x: number; y: number; w: number; h: number }[] = [];
    const ps = items.map((p) => { const [x, z] = place(p); return { node: el.querySelector<HTMLElement>(`[data-p="${p.id}"]`), s: put([x, Math.max(0.02, heightPos(p.people, log) * H), z]) }; })
      .filter((q) => q.node && !q.node.hidden).sort((a, b) => b.s.y - a.s.y);
    for (const { node, s } of ps) {
      // In the video a pillar that leaves the frame takes its label along. On the map it stays reachable by keyboard.
      if (clip && (s.x < 10 || s.x > size.width - 10 || s.y > size.height)) { node!.style.visibility = "hidden"; continue; }
      const w = node!.offsetWidth, h = (node!.firstElementChild as HTMLElement).offsetHeight, gap = 8;
      const x = Math.min(size.width - w / 2 - 6, Math.max(w / 2 + 6, s.x));
      let y = s.y - gap - h;
      for (let n = 0; n < 20; n++) { const b = boxes.find((b) => Math.abs(b.x - x) < (b.w + w) / 2 + 4 && y < b.y + b.h + 3 && y + h + 3 > b.y); if (!b) break; y = b.y - h - 3; }
      boxes.push({ x, y, w, h });
      node!.style.transform = `translate(${x - w / 2}px,${y}px)`;
      node!.style.setProperty("--stem", `${Math.max(0, s.y - y - h)}px`);
      node!.style.setProperty("--at", `${Math.min(w - 4, Math.max(4, s.x - x + w / 2))}px`);
      node!.style.visibility = s.z < 1 ? "visible" : "hidden";
    }
    for (const a of fixed) {
      const node = el.querySelector<HTMLElement>(`[data-a="${a.id}"]`); if (!node) continue;
      const s = put(a.at), w = node.offsetWidth, h = node.offsetHeight;
      const x = clip || a.kind === "tick" ? s.x : Math.min(size.width - w / 2 - 6, Math.max(w / 2 + 6, s.x)), y = s.y - h / 2;
      const covered = boxes.some((b) => Math.abs(b.x - x) < (b.w + w) / 2 && y < b.y + b.h && y + h > b.y);
      const show = s.z < 1 && !covered && x > w / 2 && x < size.width - w / 2;
      if (show) boxes.push({ x, y, w, h });
      node.style.transform = `translate(${x - w / 2}px,${y}px)`;
      node.style.visibility = show ? "visible" : "hidden";
    }
  });
  return null;
}

const TARGET = new THREE.Vector3(-0.3, 1.5, -0.2);
export function homeView(aspect: number): THREE.Vector3 {
  return new THREE.Vector3(-6.2, 8.6, 13.2).multiplyScalar(aspect < 1 ? Math.min(2, 1.18 / aspect) : Math.max(1.27, 1.9 / aspect));
}

function OrbitRig({ resetKey, shift }: { resetKey: number; shift: number }) {
  const ref = useRef<Controls>(null), { camera, size, invalidate } = useThree();
  const flying = useRef(false), touched = useRef(false);
  useEffect(() => { if (!touched.current) { camera.position.copy(homeView(size.width / size.height)); ref.current?.target.copy(TARGET); ref.current?.update(); invalidate(); } }, [size.width, size.height]);
  // Slides the picture right so the guide never covers a pillar.
  useEffect(() => {
    const c = camera as THREE.PerspectiveCamera;
    const down = size.width < size.height ? size.height * 0.06 : 40; // room for stacked labels under the bar
    if (shift || down) c.setViewOffset(size.width, size.height, -shift, -down, size.width, size.height); else c.clearViewOffset();
    invalidate();
  }, [shift, size.width, size.height]);
  useEffect(() => { if (resetKey) { flying.current = true; invalidate(); } }, [resetKey]);
  useFrame((_, dt) => {
    if (!flying.current || !ref.current) return;
    const home = homeView(size.width / size.height), k = Math.min(1, dt * 5);
    camera.position.lerp(home, k); ref.current.target.lerp(TARGET, k); ref.current.update();
    if (camera.position.distanceTo(home) < 0.03) { flying.current = false; touched.current = false; } else invalidate();
  });
  return <OrbitControls ref={ref as never} makeDefault enablePan={false} minDistance={6} maxDistance={42} maxPolarAngle={1.45} onStart={() => { flying.current = false; touched.current = true; }} />;
}

/** 20-second flight: height, then aid, then speed, ending on the back right corner. */
export const FLIGHT = 20;
const SHOTS: { t: number; pos: [number, number, number]; look: [number, number, number] }[] = [
  { t: 0, pos: [-15, 13, 22], look: [0, 1, 0] }, { t: 5, pos: [-1, 5.5, 20], look: [2.8, 1.9, -1] },
  { t: 10, pos: [9, 8.5, 18], look: [2.4, 1, -0.5] }, { t: 15, pos: [-7, 11, 12.5], look: [1.8, 0.8, -1.6] },
  { t: 20, pos: [-0.6, 6.4, 7.4], look: [4.3, 1.5, -2.8] },
];
function FlightRig({ clock }: { clock: RefObject<number> }) {
  const { camera, size } = useThree();
  // Moves the picture down a little, so the caption has clear sky behind it.
  useEffect(() => { (camera as THREE.PerspectiveCamera).setViewOffset(size.width, size.height, 0, -size.height * 0.09, size.width, size.height); }, [size.width, size.height]);
  const curves = useMemo(() => [new THREE.CatmullRomCurve3(SHOTS.map((s) => new THREE.Vector3(...s.pos))), new THREE.CatmullRomCurve3(SHOTS.map((s) => new THREE.Vector3(...s.look)))], []);
  const look = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const u = Math.min(1, clock.current / FLIGHT), seg = Math.min(3, Math.floor(u * 4)), f = u * 4 - seg, e = (seg + f * f * (3 - 2 * f)) / 4;
    curves[0].getPoint(e, camera.position); curves[1].getPoint(e, look); camera.lookAt(look);
  }, -1);
  return null;
}

/** One camera stop in the opening story. */
export interface Stop { pos: [number, number, number]; look: [number, number, number] }
function StoryRig({ stop }: { stop: Stop }) {
  const { camera, size, invalidate } = useThree();
  const look = useMemo(() => new THREE.Vector3(...stop.look), []), started = useRef(false);
  const still = useMemo(() => matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const tall = size.width < 900;
  // Keeps the subject clear of the text: right of it on wide screens, above it on phones.
  useEffect(() => { (camera as THREE.PerspectiveCamera).setViewOffset(size.width, size.height, tall ? 0 : -size.width * (size.width < 1360 ? 0.25 : 0.2), tall ? size.height * 0.2 : 0, size.width, size.height); invalidate(); }, [size.width, size.height]);
  useEffect(() => invalidate(), [stop]);
  useFrame((_, dt) => {
    const far = tall ? Math.min(1.9, 1.05 / (size.width / size.height)) : Math.max(1, 1.6 / (size.width / size.height));
    const goalLook = new THREE.Vector3(...stop.look), goal = new THREE.Vector3(...stop.pos).sub(goalLook).multiplyScalar(far).add(goalLook);
    const k = still || !started.current ? 1 : 1 - Math.exp(-Math.min(dt, 0.05) * 2.4);
    started.current = true;
    camera.position.lerp(goal, k); look.lerp(goalLook, k); camera.lookAt(look);
    if (camera.position.distanceTo(goal) > 0.01 || look.distanceTo(goalLook) > 0.01) invalidate();
  }, -1);
  return null;
}

export interface WorldProps { items: Problem[]; log: boolean; theme: Theme | null; active: string | null; layer: RefObject<HTMLDivElement | null>; fixed: Anchor[]; onOpen?(id: string): void; resetKey?: number; shift?: number; stop?: Stop; focus?: string[] | null; clock?: RefObject<number> }
export function World({ items, log, theme, active, layer, fixed, onOpen, resetKey = 0, shift = 0, stop, focus = null, clock }: WorldProps) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => invalidate(), [log, theme, active, focus]);
  useEffect(() => { document.fonts.ready.then(() => invalidate()); return () => { document.body.style.cursor = ""; }; }, []);
  return (
    <>
      <color attach="background" args={["#05070A"]} />
      <hemisphereLight args={["#cfe6f5", "#0b1a28", 1.5]} />
      <directionalLight position={[-6, 12, 9]} intensity={2.2} />
      <Stars /><Suspense fallback={null}><Earth calm={!stop} /></Suspense><Floor log={log} shelf={items.some((p) => !p.aid)} /><Astronaut />
      {items.map((p) => <Pillar key={p.id} p={p} log={log} dim={(theme !== null && p.theme !== theme) || (focus !== null && !focus.includes(p.id))} active={active === p.id} onOpen={onOpen} />)}
      {stop ? <StoryRig stop={stop} /> : clock ? <FlightRig clock={clock} /> : <OrbitRig resetKey={resetKey} shift={shift} />}
      <LabelSync layer={layer} items={items} log={log} fixed={fixed} clip={!!clock || !!stop} />
    </>
  );
}
