import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  BOOK, CHAIR, COLORS, CROWD_X, DESK, EGO_COLOR, EGO_AT, END, FLOORS, L, NAMES, WORDS, booksAt, chairShift, egoK, haterAt, laneTop,
  missilesAt, pencilOn, studentAt, type Body, type V3,
} from "../../src/templates/race/Study";
import { clamp } from "../../src/templates/race/spec";

// Study with Haters, full 3D (owner Dec 12: every character and the whole set in 3D; Gemini Dec 13 10:50 AM clearance + Codex
// 11:05 AM measured brief): the four students, the twenty crowd members (true 3D skeletons from Study.tsx), desks, chairs, every
// book, pencil, thrown card and paper ball are Three.js geometry under ONE locked perspective camera. The camera's z = 0 plane
// maps 1:1 onto the 1080×1920 screen, so the flat pills / grade cards / HUD drawn by production line up exactly. WebGL runs
// only here (SwiftShader, --gl=swangle); bake-study-haters.sh bakes this to public/race/study-haters-3d.mp4, which production
// plays. Gore-free: thrown things are paper cards and paper balls; nobody is hurt.
export const SH3D = { w: 1080, h: 1920, frames: Math.round(END * 60) } as const;
const D = 1450, FOV = (2 * Math.atan(960 / D) * 180) / Math.PI;
const V = (x: number, y: number, z = 0): V3 => [x, -y, z];
const rgb = (c: string) => `rgb(${c})`;

const canvasTex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
const useTextures = () => useMemo(() => {
  const words: Record<string, THREE.Texture> = {};
  for (const w of WORDS) words[w] = canvasTex(256, 128, (c) => {
    c.fillStyle = "#2A0F12"; c.fillRect(0, 0, 256, 128);
    c.strokeStyle = "#EF4444"; c.lineWidth = 10; c.strokeRect(8, 8, 240, 112);
    c.fillStyle = "#FFE4E4"; c.font = `900 ${w.length > 5 ? 50 : 62}px Inter, Arial, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText(w, 128, 68);
  });
  const walls = COLORS.map((col) => canvasTex(16, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#05070D"); g.addColorStop(0.7, "#0B1020"); g.addColorStop(1, `rgba(${col},0.22)`);
    c.fillStyle = "#070A14"; c.fillRect(0, 0, 16, 256); c.fillStyle = g; c.fillRect(0, 0, 16, 256);
  }));
  const page = canvasTex(128, 64, (c) => {
    c.fillStyle = "#F3EFE2"; c.fillRect(0, 0, 128, 64);
    c.fillStyle = "rgba(70,80,100,0.45)"; for (let i = 0; i < 7; i++) { c.fillRect(8, 8 + i * 7, 50, 2); c.fillRect(70, 8 + i * 7, 50, 2); }
    c.fillStyle = "rgba(0,0,0,0.25)"; c.fillRect(62, 0, 4, 64);
  });
  return { words, walls, page };
}, []);

// ── primitives ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const UP = new THREE.Vector3(0, 1, 0);
type Mat = { color: string; emissive?: string; ei?: number; basic?: boolean; side?: THREE.Side; opacity?: number };
const material = (m: Mat) => m.basic
  ? <meshBasicMaterial color={m.color} side={m.side ?? THREE.FrontSide} transparent={(m.opacity ?? 1) < 1} opacity={m.opacity ?? 1} depthWrite={(m.opacity ?? 1) >= 1} />
  : <meshStandardMaterial color={m.color} emissive={m.emissive ?? "#000000"} emissiveIntensity={m.ei ?? 1} roughness={0.45} metalness={0.05} transparent={(m.opacity ?? 1) < 1} opacity={m.opacity ?? 1} />;
const Seg: React.FC<{ a: V3; b: V3; r: number; m: Mat }> = ({ a, b, r, m }) => {
  const A = new THREE.Vector3(...V(...a)), B = new THREE.Vector3(...V(...b)), d = B.clone().sub(A), l = Math.max(0.01, d.length());
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize());
  return (
    <group>
      <mesh position={A.clone().add(B).multiplyScalar(0.5)} quaternion={q}><cylinderGeometry args={[r, r, l, 10, 1, true]} />{material(m)}</mesh>
      <mesh position={B}><sphereGeometry args={[r, 10, 8]} />{material(m)}</mesh>
    </group>
  );
};
const Ball: React.FC<{ p: V3; r: number; m: Mat; seg?: number }> = ({ p, r, m, seg = 18 }) => (
  <mesh position={V(...p)}><sphereGeometry args={[r, seg, Math.round(seg * 0.75)]} />{material(m)}</mesh>
);
const Box: React.FC<{ p: V3; s: V3; m: Mat; rot?: [number, number, number] }> = ({ p, s, m, rot = [0, 0, 0] }) => (
  <mesh position={V(...p)} rotation={rot}><boxGeometry args={s} />{material(m)}</mesh>
);

// ── figures ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
type Look = { body: Mat; head?: Mat; rim?: string; rimW?: number; band?: string; armGlow?: number; armColor?: string; crown?: number; r?: number };
const jit = (p: V3, k: number, f: number, s: number): V3 => (k > 0.02 ? [p[0] + Math.sin(f * 2.9 + s) * k * 2.5, p[1] + Math.sin(f * 3.7 + s * 1.7) * k * 2, p[2]] : p);
const Figure: React.FC<{ b: Body; look: Look; f: number }> = ({ b, look, f }) => {
  if (b.alpha <= 0.01) return null;
  const tr = b.trem, R = look.r ?? 6.5;
  const sN = jit(b.shN, tr * 0.6, f, 1), sF = jit(b.shF, tr * 0.6, f, 2), eN = jit(b.elN, tr, f, 3), eF = jit(b.elF, tr, f, 4), hd = jit(b.head, tr * 0.4, f, 7);
  const op = b.alpha < 1 ? { opacity: b.alpha } : {};
  const body: Mat = { ...look.body, ...op };
  const arm: Mat = look.armGlow && look.armGlow > 0.03 ? { color: "#2A1240", emissive: look.armColor ?? "#C084FC", ei: look.armGlow, ...op } : body;
  const segs = (r: number, m: Mat, am: Mat) => (
    <>
      <Seg a={b.hip} b={b.nk} r={r * 1.25} m={m} />
      <Seg a={sN} b={sF} r={r} m={m} />
      <Seg a={b.hiN} b={b.knN} r={r} m={m} /><Seg a={b.knN} b={b.ftN} r={r} m={m} />
      <Seg a={b.hiF} b={b.knF} r={r} m={m} /><Seg a={b.knF} b={b.ftF} r={r} m={m} />
      <Seg a={sN} b={eN} r={r} m={am} /><Seg a={eN} b={b.haN} r={r} m={am} />
      <Seg a={sF} b={eF} r={r} m={am} /><Seg a={eF} b={b.haF} r={r} m={am} />
    </>
  );
  return (
    <group>
      {look.rim && b.alpha > 0.5 && segs(R + (look.rimW ?? 2.2), { color: look.rim, basic: true, side: THREE.BackSide }, { color: look.rim, basic: true, side: THREE.BackSide })}
      {look.rim && b.alpha > 0.5 && <Ball p={hd} r={L.head + (look.rimW ?? 2.2)} m={{ color: look.rim, basic: true, side: THREE.BackSide }} />}
      {segs(R, body, arm)}
      <Ball p={hd} r={L.head} m={{ ...(look.head ?? look.body), ...op }} />
      <Ball p={b.haN} r={R * 1.3} m={arm} seg={10} /><Ball p={b.haF} r={R * 1.3} m={arm} seg={10} />
      {look.band && (() => {
        const tilt = Math.atan2(hd[0] - b.nk[0], b.nk[1] - hd[1]);
        return <mesh position={V(hd[0], hd[1] - 5, hd[2])} rotation={[Math.PI / 2, 0, -tilt]}><torusGeometry args={[L.head + 0.8, 2.6, 8, 24]} /><meshBasicMaterial color={look.band} /></mesh>;
      })()}
      {(look.crown ?? 0) > 0.02 && (() => {
        const tilt = Math.atan2(hd[0] - b.nk[0], b.nk[1] - hd[1]), c = look.crown!;
        return (
          <group position={V(hd[0], hd[1] - L.head - 4, hd[2])} rotation={[0, 0, -tilt]} scale={[c, c, c]}>
            <mesh><cylinderGeometry args={[11, 10, 9, 10, 1, true]} /><meshStandardMaterial color="#FACC15" emissive="#B45309" emissiveIntensity={0.6} metalness={0.8} roughness={0.25} side={THREE.DoubleSide} /></mesh>
            {[0, 1, 2, 3, 4].map((k) => { const a = (k / 5) * Math.PI * 2; return <mesh key={k} position={[Math.cos(a) * 10, 8, Math.sin(a) * 10]}><coneGeometry args={[3.2, 9, 6]} /><meshStandardMaterial color="#FACC15" emissive="#B45309" emissiveIntensity={0.6} metalness={0.8} roughness={0.25} /></mesh>; })}
          </group>
        );
      })()}
    </group>
  );
};

// ── the set ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
const Lane: React.FC<{ i: number; wall: THREE.Texture; t: number }> = ({ i, wall, t }) => {
  const F = FLOORS[i], top = laneTop(i), c = i === 3 && t >= EGO_AT ? EGO_COLOR : COLORS[i];
  return (
    <group>
      {/* back wall (dark, tinted toward the floor in the lane colour) */}
      <mesh position={V(540, (top + F) / 2 + 6, -72)}><planeGeometry args={[1500, F - top + 14]} /><meshBasicMaterial map={wall} /></mesh>
      {/* floor slab + its neon front edge */}
      <Box p={[540, F + 7, 0]} s={[1500, 14, 140]} m={{ color: "#0E1220" }} />
      <Box p={[540, F + 1, 71]} s={[1500, 3, 2]} m={{ color: rgb(c), basic: true }} />
      <mesh position={V(540, F + 1.5, 0)} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1500, 140]} /><meshStandardMaterial color="#141A2C" roughness={0.6} /></mesh>
    </group>
  );
};
const Desk: React.FC<{ i: number; t: number }> = ({ i }) => {
  const F = FLOORS[i], y = F - DESK.top, w = DESK.x1 - DESK.x0, cx = (DESK.x0 + DESK.x1) / 2;
  const wood: Mat = { color: "#5B4636" }, leg: Mat = { color: "#2B2F3A" };
  return (
    <group>
      <Box p={[cx, y + 4, 0]} s={[w, 8, 70]} m={wood} />
      <Box p={[DESK.x0 + 8, (y + F) / 2 + 4, 26]} s={[6, F - y - 8, 6]} m={leg} />
      <Box p={[DESK.x1 - 8, (y + F) / 2 + 4, 26]} s={[6, F - y - 8, 6]} m={leg} />
      <Box p={[DESK.x0 + 8, (y + F) / 2 + 4, -26]} s={[6, F - y - 8, 6]} m={leg} />
      <Box p={[DESK.x1 - 8, (y + F) / 2 + 4, -26]} s={[6, F - y - 8, 6]} m={leg} />
    </group>
  );
};
const Chair: React.FC<{ i: number; t: number }> = ({ i, t }) => {
  const F = FLOORS[i], dx = chairShift(i, t), x = CHAIR.x + dx, bx = CHAIR.back + dx, seat = F - CHAIR.seat;
  const m: Mat = { color: "#3A4050" };
  return (
    <group>
      <Box p={[x, seat + 3, 0]} s={[54, 6, 44]} m={m} />
      <Box p={[bx, seat - 36, 0]} s={[6, 72, 40]} m={m} />
      {[[x - 22, 18], [x + 22, 18], [x - 22, -18], [x + 22, -18]].map(([lx, lz], k) => <Box key={k} p={[lx, (seat + F) / 2 + 3, lz]} s={[4, F - seat - 6, 4]} m={m} />)}
    </group>
  );
};
const COVERS = ["#2F6FB0", "#B0472F", "#3F8F5A", "#8F6A2F", "#6A3F8F", "#2F8F8C", "#9A3F6A", "#55606F", "#B08A2F", "#3F4F9A"];
const Book: React.FC<{ p: V3; rot: [number, number, number]; open: number; done: boolean; k: number; page: THREE.Texture; hero: boolean }> = ({ p, rot, open, done, k, page, hero }) => {
  const cover = COVERS[k % COVERS.length];
  const o = clamp(open);
  if (o > 0.5) { // an open book lying flat: two covers + pages
    const w = BOOK.w * (1 + o * 0.9);
    return (
      <group position={V(...p)} rotation={rot}>
        <mesh position={[0, -2, 0]}><boxGeometry args={[w, 2, BOOK.d]} /><meshStandardMaterial color={cover} roughness={0.7} /></mesh>
        <mesh position={[0, 0.6, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[w - 4, BOOK.d - 4]} /><meshStandardMaterial map={page} roughness={0.9} /></mesh>
      </group>
    );
  }
  return (
    <group position={V(...p)} rotation={rot}>
      <mesh><boxGeometry args={[BOOK.w, BOOK.h, BOOK.d]} /><meshStandardMaterial color={cover} roughness={0.6} /></mesh>
      <mesh position={[0, 0, BOOK.d / 2 + 0.3]}><planeGeometry args={[BOOK.w - 6, BOOK.h - 3]} /><meshStandardMaterial color="#EFE9DA" roughness={0.9} /></mesh>
      {done && hero && <mesh position={[BOOK.w / 2 - 8, -BOOK.h / 2 - 5, BOOK.d / 2 + 0.6]}><planeGeometry args={[5, 12]} /><meshBasicMaterial color="#38BDF8" /></mesh>}
    </group>
  );
};
const Missile: React.FC<{ p: V3; rot: [number, number, number]; ball: boolean; word: string; tex: Record<string, THREE.Texture> }> = ({ p, rot, ball, word, tex }) => (
  ball
    ? <mesh position={V(...p)} rotation={rot}><icosahedronGeometry args={[8, 0]} /><meshStandardMaterial color="#F1EEE6" roughness={1} flatShading /></mesh>
    : (
      <group position={V(...p)} rotation={rot}>
        <mesh><boxGeometry args={[56, 28, 1.6]} /><meshStandardMaterial color="#2A0F12" /></mesh>
        <mesh position={[0, 0, 0.9]}><planeGeometry args={[56, 28]} /><meshBasicMaterial map={tex[word]} /></mesh>
      </group>
    )
);
const Pencil: React.FC<{ b: Body }> = ({ b }) => {
  const tip: V3 = [b.haN[0] - 4, b.haN[1] + 6, b.haN[2]], end: V3 = [b.haN[0] + 12, b.haN[1] - 16, b.haN[2]];
  return <Seg a={tip} b={end} r={2} m={{ color: "#FACC15" }} />;
};

const Cam: React.FC = () => {
  const { camera } = useThree();
  const c = camera as THREE.PerspectiveCamera;
  c.fov = FOV; c.aspect = 1080 / 1920; c.near = 100; c.far = 5000;
  c.position.set(540, -960, D); c.lookAt(540, -960, 0); c.updateProjectionMatrix(); c.updateMatrixWorld();
  return null;
};
const HERO: Look = { body: { color: "#F4F4F6", emissive: "#A9C4DE", ei: 0.22 }, head: { color: "#FFFFFF", emissive: "#A9C4DE", ei: 0.22 }, rim: "#38BDF8", rimW: 2.6, band: "#38BDF8", r: 6.8 };
const HATER: Look = { body: { color: "#5E6573", emissive: "#1A1D24", ei: 0.4 }, r: 6 };
const HATER_BACK: Look = { body: { color: "#30343D", emissive: "#0C0E12", ei: 0.3 }, r: 5.6 }; // the faded back row

const Scene3D: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const tx = useTextures();
  const students = [0, 1, 2, 3].map((i) => studentAt(i, t));
  const ego = egoK(t);
  const looks: Look[] = [
    { body: { color: "#4A4326", emissive: "#3A300A", ei: 0.3 }, rim: "#D4AF1A", rimW: 2.2 },
    HERO,
    { body: { color: "#3A2852", emissive: "#2E1450", ei: 0.35 }, rim: "#A855F7", rimW: 2.2, armGlow: 0.3 + 0.5 * clamp((t - 18) / 12) * (0.75 + 0.25 * Math.sin(t * 9)), armColor: "#C084FC" },
    { body: { color: ego > 0.5 ? "#5A3814" : "#4A2022", emissive: ego > 0.5 ? "#5A2A08" : "#3A0A0A", ei: 0.35 }, rim: ego > 0.5 ? "#F97316" : "#EF4444", rimW: 2.4,
      armGlow: t > 4.6 && t < 33.6 ? 0.35 + 0.3 * Math.abs(Math.sin(t * 5.2)) : 0, armColor: "#EF4444", crown: ego },
  ];
  return (
    <group>
      <ambientLight intensity={0.5} color="#B8C2D6" />
      <hemisphereLight args={["#AFC3E0", "#1A1612", 0.5]} />
      <directionalLight position={[540 - 500, -960 + 900, 1600]} intensity={2.0} color="#FFF3E2" />
      <directionalLight position={[900, -400, -1200]} intensity={0.6} color="#9CC8FF" />
      {FLOORS.map((F, i) => (
        <pointLight key={i} position={V(260, F - 230, 220)} intensity={i === 1 ? 2.2 : 1.3} distance={700} decay={1} color={i === 1 ? "#DDF4FF" : "#FFE2C0"} />
      ))}
      {[0, 1, 2, 3].map((i) => <Lane key={i} i={i} wall={tx.walls[i]} t={t} />)}
      {/* DISCIPLINE's slow 2.4 s breathing halo */}
      {(() => { const b = students[1], k = 0.5 + 0.5 * Math.sin((t / 2.4) * Math.PI * 2); const c: V3 = [(b.head[0] + b.hip[0]) / 2, (b.head[1] + b.hip[1]) / 2, -60];
        return <mesh position={V(...c)}><circleGeometry args={[78 + 8 * k, 40]} /><meshBasicMaterial color="#38BDF8" transparent opacity={0.08 + 0.05 * k} depthWrite={false} /></mesh>; })()}
      {[0, 1, 2, 3].map((i) => (
        <group key={i}>
          <Desk i={i} t={t} />
          <Chair i={i} t={t} />
          {booksAt(i, t).map((bk, k) => <Book key={k} {...bk} k={k + i * 3} page={tx.page} hero={i === 1} />)}
          <Figure b={students[i]} look={looks[i]} f={f} />
          {pencilOn(i, t) && <Pencil b={students[i]} />}
          {CROWD_X.map((_, j) => <Figure key={j} b={haterAt(i, j, t)} look={j % 2 ? HATER_BACK : HATER} f={f} />)}
          {missilesAt(i, t).map((m) => <Missile key={m.key} p={m.p} rot={m.rot} ball={m.ball} word={m.word} tex={tx.words} />)}
        </group>
      ))}
    </group>
  );
};

export const Study3D: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 60, f = frame / 2;
  return (
    <AbsoluteFill style={{ backgroundColor: "#05070D" }}>
      <ThreeCanvas width={SH3D.w} height={SH3D.h} flat camera={{ fov: FOV, position: [540, -960, D], near: 100, far: 5000 }} gl={{ antialias: true, preserveDrawingBuffer: true }}>
        <Cam />
        <Scene3D t={t} f={f} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
// unused-import guard for names kept for readers of this file
void NAMES;
