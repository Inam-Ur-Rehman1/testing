import React, { createContext, useContext, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { noise2D } from "@remotion/noise";
import { joints, type Pose } from "../../src/templates/viral/rig";
import {
  BEAMS, BEAT, CEIL, DESKS, DOOR_H, END, FIRES, FIGS, G, PANEL_H, PANEL_TOP, PINNED, PLANKS, RUBBLE, SLAB, TRAPPED, WALL, X_EXIT,
  beamAt, camX, crowd, laneColour, plankAt, saveTimes, slabAt, SLAB_FAR, type Fig,
} from "../../src/templates/race/Fire";
import { clamp, lerp, smooth } from "../../src/templates/race/spec";

// Fire, full 3D (owner rule: every character and the whole set in 3D): four burning office hallways (brick back walls,
// windows, shelves, desks, cabinets, ceilings with joists, floors, floor and desk fires, smoke, embers, the EXIT doorway and
// the night outside), the four runners, the grey office workers, the falling beams, the debris, the plank and the ceiling
// slab are Three.js geometry under ONE locked perspective camera (no zoom, no cuts). Each hallway is its own band (clipping
// planes through the camera) whose set slides sideways under it to follow its runner, like the source's per-lane follow;
// camX in src/templates/race/Fire.tsx is the shared offset, so the flat labels / tags / HUD that production draws on top line
// up exactly. WebGL runs only here (SwiftShader, --gl=swangle); bake-fire.sh bakes this to public/race/fire-3d.mp4.
export const FIRE3D = { w: 1080, h: 1920, frames: Math.round(END * 60) } as const;
const D = 1450, FOV = (2 * Math.atan(960 / D) * 180) / Math.PI;
const ZB = -130, ZF = 80;
const win = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
type V3 = [number, number, number];
const V = (x: number, y: number, z = 0): V3 => [x, -y, z];
const rnd = (seed: number) => { let s = seed * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; };

const Clip = createContext<THREE.Plane[] | undefined>(undefined);
const useClip = () => useContext(Clip);
const band = (y0: number, y1: number) => {
  const C = new THREE.Vector3(540, -960, D);
  const plane = (y: number, inside: number) => {
    const p = new THREE.Plane().setFromCoplanarPoints(C, new THREE.Vector3(0, -y, 0), new THREE.Vector3(1080, -y, 0));
    if (p.distanceToPoint(new THREE.Vector3(540, -inside, 0)) < 0) p.negate();
    return p;
  };
  return [plane(y0, (y0 + y1) / 2), plane(y1, (y0 + y1) / 2)];
};

const Box: React.FC<{ x0: number; x1: number; y0: number; y1: number; z0?: number; z1?: number; color?: string; map?: THREE.Texture; emissive?: string; ei?: number; rough?: number; cast?: boolean; opacity?: number; basic?: boolean; rot?: number }> = ({ x0, x1, y0, y1, z0 = ZB, z1 = ZF, color = "#ffffff", map, emissive, ei = 1, rough = 0.9, cast = true, opacity = 1, basic = false, rot = 0 }) => {
  const clip = useClip();
  if (x1 - x0 < 0.01 || y1 - y0 < 0.01) return null;
  const tr = opacity < 1;
  return (
    <mesh position={V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)} rotation={[0, 0, -rot]} castShadow={cast && !basic && !tr} receiveShadow={!basic}>
      <boxGeometry args={[x1 - x0, y1 - y0, z1 - z0]} />
      {basic
        ? <meshBasicMaterial color={color} map={map} transparent={tr} opacity={opacity} clippingPlanes={clip} depthWrite={!tr} />
        : <meshStandardMaterial color={color} map={map} emissive={emissive ?? "#000000"} emissiveIntensity={ei} roughness={rough} transparent={tr} opacity={opacity} clippingPlanes={clip} />}
    </mesh>
  );
};

// ── textures (built once, deterministic) ──────────────────────────────────────────────────────────────────────────────
const canvasTex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, rx = 1, ry = 1) => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
const WALL_LEN = X_EXIT + 400;
const useTextures = () => useMemo(() => {
  const R = rnd(11);
  return {
    brick: canvasTex(256, 128, (c) => {
      c.fillStyle = "#3A2418"; c.fillRect(0, 0, 256, 128);
      for (let row = 0; row < 8; row++) for (let i = -1; i < 9; i++) {
        const x = i * 32 + (row % 2 ? 16 : 0), y = row * 16, v = 0.75 + R() * 0.35;
        c.fillStyle = `rgb(${Math.round(150 * v)},${Math.round(78 * v)},${Math.round(50 * v)})`; c.fillRect(x + 1, y + 1, 30, 14);
      }
    }, WALL_LEN / 256, 2.4),
    floor: canvasTex(128, 32, (c) => {
      c.fillStyle = "#4A3A30"; c.fillRect(0, 0, 128, 32);
      for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? "#57463A" : "#433429"; c.fillRect(i * 16, 0, 15, 32); }
    }, WALL_LEN / 128, 1),
    window: canvasTex(128, 96, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 96); g.addColorStop(0, "#1B2244"); g.addColorStop(1, "#3A2A44");
      c.fillStyle = g; c.fillRect(0, 0, 128, 96);
      for (let i = 0; i < 40; i++) { c.fillStyle = R() < 0.5 ? "rgba(255,206,120,0.85)" : "rgba(255,150,90,0.6)"; c.fillRect(R() * 128, 40 + R() * 56, 2, 2); }
      c.strokeStyle = "#2A1A14"; c.lineWidth = 6; c.strokeRect(0, 0, 128, 96); c.beginPath(); c.moveTo(64, 0); c.lineTo(64, 96); c.moveTo(0, 48); c.lineTo(128, 48); c.stroke();
    }),
    books: canvasTex(128, 128, (c) => {
      c.fillStyle = "#2B1B12"; c.fillRect(0, 0, 128, 128);
      const cols = ["#8C3B2E", "#2F5C7A", "#C9A24A", "#556B2F", "#7A4E8C", "#B5652E"];
      for (let r = 0; r < 4; r++) for (let x = 4; x < 124;) { const w = 6 + R() * 8, h = 18 + R() * 10; c.fillStyle = cols[Math.floor(R() * cols.length)]; c.fillRect(x, r * 32 + 30 - h, w, h); x += w + 1; }
      c.fillStyle = "#1A100B"; for (let r = 0; r < 4; r++) c.fillRect(0, r * 32 + 29, 128, 3);
    }),
    exit: canvasTex(128, 48, (c) => {
      c.fillStyle = "#0E7A3A"; c.fillRect(0, 0, 128, 48);
      c.fillStyle = "#E9FFE9"; c.font = "bold 30px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("EXIT", 64, 26);
    }),
    night: canvasTex(256, 256, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, "#060914"); g.addColorStop(1, "#141A33");
      c.fillStyle = g; c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 70; i++) { const a = 0.3 + R() * 0.7; c.fillStyle = `rgba(230,236,255,${a})`; c.fillRect(R() * 256, R() * 256, 1.5, 1.5); }
    }, 3, 1),
    glow: canvasTex(128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, "rgba(255,255,255,0.95)"); g.addColorStop(0.45, "rgba(255,255,255,0.35)"); g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    }),
    haze: canvasTex(8, 128, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, "rgba(10,8,8,0.95)"); g.addColorStop(0.45, "rgba(30,24,22,0.45)"); g.addColorStop(1, "rgba(30,24,22,0)");
      c.fillStyle = g; c.fillRect(0, 0, 8, 128);
    }),
  };
}, []);
type Tex = ReturnType<typeof useTextures>;

// ── one flame cluster: flickering emissive cones + a glow card ───────────────────────────────────────────────────────
const Flame: React.FC<{ x: number; y: number; z: number; t: number; s: number; seed: number; tx: Tex }> = ({ x, y, z, t, s, seed, tx }) => {
  const clip = useClip();
  const R = rnd(seed);
  const parts = Array.from({ length: 6 }, (_, i) => ({ dx: (R() - 0.5) * 60, h: 40 + R() * 40, r: 10 + R() * 9, c: i % 3 === 0 ? "#FFE08A" : i % 3 === 1 ? "#FF9A2E" : "#FF5A1F", ph: R() * 10 }));
  return (
    <group>
      <mesh position={V(x, y - 30 * s, z - 6)}><planeGeometry args={[200 * s, 150 * s]} /><meshBasicMaterial map={tx.glow} color="#FF7A2A" transparent opacity={0.42} depthWrite={false} clippingPlanes={clip} /></mesh>
      {parts.map((p, i) => {
        const fl = 0.75 + 0.35 * noise2D(`fl${seed}`, i, t * 3.2 + p.ph), h = p.h * s * fl;
        return <mesh key={i} position={V(x + p.dx * s + 4 * Math.sin(t * 7 + p.ph), y - h / 2, z + (i % 3) * 4)}><coneGeometry args={[p.r * s, h, 7]} /><meshBasicMaterial color={p.c} transparent opacity={0.92} clippingPlanes={clip} /></mesh>;
      })}
    </group>
  );
};
const Smoke: React.FC<{ x: number; y: number; t: number; k: number; seed: number; spread?: number }> = ({ x, y, t, k, seed, spread = 70 }) => {
  const clip = useClip();
  const R = rnd(seed);
  return <group>{Array.from({ length: 6 }, (_, i) => {
    const life = 2.2 + R() * 1.2, ph = ((t + R() * 4) / life) % 1, dx = (R() - 0.5) * spread;
    return <mesh key={i} position={V(x + dx + 20 * ph, y - 40 - 160 * ph, -60 + R() * 40)}><sphereGeometry args={[(14 + 26 * ph) * (0.7 + 0.5 * R()), 8, 6]} /><meshBasicMaterial color="#141110" transparent opacity={0.4 * k * Math.sin(Math.PI * ph)} depthWrite={false} clippingPlanes={clip} /></mesh>;
  })}</group>;
};
const Embers: React.FC<{ x: number; y: number; t: number; seed: number; n?: number }> = ({ x, y, t, seed, n = 8 }) => {
  const clip = useClip();
  const R = rnd(seed);
  return <group>{Array.from({ length: n }, (_, i) => {
    const life = 1.4 + R(), ph = ((t + R() * 3) / life) % 1, dx = (R() - 0.5) * 120 + 18 * Math.sin(t * 2 + i);
    return <mesh key={i} position={V(x + dx, y - 20 - 200 * ph, -40 + R() * 80)}><sphereGeometry args={[2 + 1.6 * (1 - ph), 5, 4]} /><meshBasicMaterial color={i % 2 ? "#FFB347" : "#FFE29A"} transparent opacity={1 - ph} depthWrite={false} clippingPlanes={clip} /></mesh>;
  })}</group>;
};
const Dust: React.FC<{ x: number; y: number; at: number; t: number; seed: number; scale?: number }> = ({ x, y, at, t, seed, scale = 0.8 }) => {
  const clip = useClip();
  const u = (t - at) / 0.7;
  if (u < 0 || u > 1) return null;
  const R = rnd(seed);
  return <group>{Array.from({ length: 8 }, (_, i) => {
    const a = R() * Math.PI, sp = (30 + R() * 70) * scale, r0 = (10 + R() * 12) * scale;
    return <mesh key={i} position={V(x + Math.cos(a) * sp * u * (R() < 0.5 ? -1 : 1), y - 6 - Math.sin(a) * sp * 0.5 * u, -20 + R() * 60)}><sphereGeometry args={[r0 * (0.6 + 1.6 * u), 8, 6]} /><meshStandardMaterial color="#7d736c" transparent opacity={0.5 * (1 - u)} depthWrite={false} clippingPlanes={clip} /></mesh>;
  })}</group>;
};
const Ring: React.FC<{ x: number; y: number; at: number; t: number; size?: number; color?: string; dur?: number; z?: number }> = ({ x, y, at, t, size = 0.6, color = "#FFFFFF", dur = 0.45, z = 30 }) => {
  const clip = useClip();
  const u = (t - at) / dur;
  if (u < 0 || u > 1) return null;
  return <mesh position={V(x, y, z)}><torusGeometry args={[(20 + 130 * u) * size, (6 - 4 * u) * size, 8, 40]} /><meshBasicMaterial color={color} transparent opacity={1 - u} depthWrite={false} clippingPlanes={clip} /></mesh>;
};

// ── the hallway (identical in all four: the equal starting rules) ──────────────────────────────────────────────────────
const JOISTS = Array.from({ length: Math.ceil(WALL_LEN / 160) }, (_, i) => -160 + i * 160);
const WINDOWS = [150, 790, 1430, 2070], SHELVES = [450, 1090, 1730, 2370], CABINETS = [40, 680, 1320, 1960];
const Hallway: React.FC<{ k: number; t: number; cam: number; tx: Tex }> = ({ k, t, cam, tx }) => {
  const top = PANEL_TOP[k], g = G(k), bot = top + PANEL_H;
  const vis = (x: number, w = 200) => x + w > cam - 120 && x - w < cam + 1200;
  const grow = 1 + 0.5 * smooth(win(t, 0, END));
  return (
    <group>
      {/* the brick back wall up to the exit, the night beyond it */}
      <Box x0={-300} x1={X_EXIT - 40} y0={top} y1={bot} z0={ZB - 10} z1={ZB} color="#B9B0A8" map={tx.brick} rough={1} />
      <Box x0={X_EXIT + 50} x1={X_EXIT + 1400} y0={top} y1={bot} z0={ZB - 220} z1={ZB - 210} color="#FFFFFF" map={tx.night} basic />
      {/* ceiling + joists, the smoke haze under it */}
      <Box x0={-300} x1={X_EXIT + 40} y0={top} y1={top + CEIL} color="#1E1714" />
      {JOISTS.filter((x) => vis(x, 60) && x < X_EXIT - 40).map((x) => <Box key={x} x0={x - 9} x1={x + 9} y0={top + CEIL} y1={top + CEIL + 14} z0={ZB} z1={ZF} color="#3A2A1E" />)}
      <mesh position={V(Math.min(cam + 540, X_EXIT - 200), top + 70, ZB + 6)}><planeGeometry args={[1500, 150]} /><meshBasicMaterial map={tx.haze} transparent opacity={0.5 + 0.35 * smooth(win(t, 0, END))} depthWrite={false} clippingPlanes={useClip()} /></mesh>
      {/* floor (continues outside as dark pavement) */}
      <Box x0={-300} x1={X_EXIT + 40} y0={g} y1={bot} color="#8C7A6A" map={tx.floor} />
      <Box x0={X_EXIT + 40} x1={X_EXIT + 1400} y0={g} y1={bot} color="#23252B" />
      {/* windows, shelves, cabinets on the back wall; desks in front of it */}
      {WINDOWS.filter((x) => vis(x)).map((x) => <Box key={x} x0={x - 70} x1={x + 70} y0={top + 64} y1={top + 168} z0={ZB} z1={ZB + 3} color="#FFFFFF" map={tx.window} basic />)}
      {SHELVES.filter((x) => vis(x)).map((x) => <Box key={x} x0={x - 60} x1={x + 60} y0={g - 170} y1={g} z0={ZB} z1={ZB + 34} color="#C8B8A8" map={tx.books} />)}
      {CABINETS.filter((x) => vis(x)).map((x) => <group key={x}><Box x0={x - 26} x1={x + 26} y0={g - 104} y1={g} z0={ZB} z1={ZB + 40} color="#6E737C" rough={0.6} />{[0, 1, 2].map((i) => <Box key={i} x0={x - 8} x1={x + 8} y0={g - 90 + i * 32} y1={g - 86 + i * 32} z0={ZB + 40} z1={ZB + 43} color="#2A2D33" />)}</group>)}
      {DESKS.filter((x) => vis(x)).map((x) => (
        <group key={x}>
          <Box x0={x - 62} x1={x + 62} y0={g - 62} y1={g - 54} z0={-110} z1={-40} color="#6B4A33" />
          <Box x0={x - 58} x1={x - 50} y0={g - 54} y1={g} z0={-104} z1={-96} color="#3C2A1D" /><Box x0={x + 50} x1={x + 58} y0={g - 54} y1={g} z0={-104} z1={-96} color="#3C2A1D" />
          <Box x0={x - 58} x1={x - 50} y0={g - 54} y1={g} z0={-54} z1={-46} color="#3C2A1D" /><Box x0={x + 50} x1={x + 58} y0={g - 54} y1={g} z0={-54} z1={-46} color="#3C2A1D" />
          <Box x0={x - 20} x1={x + 16} y0={g - 92} y1={g - 62} z0={-90} z1={-84} color="#1D2330" />
        </group>
      ))}
      {/* the loose floor planks (the same three in every hallway; P3's middle-right one is DISCIPLINE's lever) */}
      {PLANKS.filter((x) => vis(x) && !(k === 2 && x === PLANKS[2])).map((x) => <Box key={x} x0={x - 60} x1={x + 60} y0={g - 7} y1={g} z0={-14} z1={14} color="#9A6B3F" rot={0.02} />)}
      {/* fires: on the floor against the wall and on two desks, growing through the video */}
      {FIRES.filter((x) => vis(x)).map((x, i) => <group key={x}><Flame x={x} y={g} z={ZB + 40} t={t} s={0.9 * grow} seed={k * 10 + i} tx={tx} /><Smoke x={x} y={g - 60} t={t} k={0.8} seed={k * 10 + i + 50} /><Embers x={x} y={g - 40} t={t} seed={k * 10 + i + 90} /></group>)}
      {[DESKS[0], DESKS[2]].filter((x) => vis(x)).map((x, i) => <Flame key={x} x={x - 10} y={g - 62} z={-80} t={t} s={0.6 * grow} seed={k * 10 + i + 5} tx={tx} />)}
      {/* the EXIT doorway: jambs, lintel, the green sign — the same distance in every hallway; all of it sits behind the
          figures' plane, so nobody crossing (or carried across) is ever hidden by the frame */}
      <Box x0={X_EXIT - 40} x1={X_EXIT} y0={top} y1={bot} z0={ZB - 10} z1={-60} color="#2B211B" />
      <Box x0={X_EXIT - 40} x1={X_EXIT + 50} y0={top} y1={g - DOOR_H} z0={ZB - 10} z1={-60} color="#2B211B" />
      <Box x0={X_EXIT + 40} x1={X_EXIT + 50} y0={g - DOOR_H} y1={g} z0={ZB - 10} z1={ZB + 30} color="#2B211B" />
      <Box x0={X_EXIT - 120} x1={X_EXIT - 44} y0={top + 34} y1={top + 62} z0={ZB + 2} z1={ZB + 12} color="#FFFFFF" map={tx.exit} basic />
      <mesh position={V(X_EXIT - 82, top + 48, ZB + 14)}><planeGeometry args={[150, 70]} /><meshBasicMaterial map={tx.glow} color="#22C55E" transparent opacity={0.4} depthWrite={false} clippingPlanes={useClip()} /></mesh>
    </group>
  );
};

// ── the figures: the shared 3D stickman rig (capsule limbs, sphere joints and head) ─────────────────────────────────────
const UP = new THREE.Vector3(0, 1, 0);
type Look = { body: string; rim: string; rimW: number; emissive?: string; ei?: number; head?: string; band?: boolean; op?: number; lite?: boolean };
const Seg: React.FC<{ a: V3; b: V3; r: number; color: string; emissive?: string; ei?: number; basic?: boolean; side?: THREE.Side; opacity?: number; shadow?: boolean; n?: number }> = ({ a, b, r, color, emissive, ei = 1, basic, side = THREE.FrontSide, opacity = 1, shadow = true, n = 12 }) => {
  const clip = useClip();
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = Math.max(0.01, d.length());
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize());
  const mid = A.clone().add(B).multiplyScalar(0.5);
  const tr = opacity < 1;
  const mat = basic
    ? <meshBasicMaterial color={color} side={side} transparent={tr} opacity={opacity} clippingPlanes={clip} depthWrite={!tr} />
    : <meshStandardMaterial color={color} emissive={emissive ?? "#000000"} emissiveIntensity={ei} roughness={0.4} metalness={0.08} transparent={tr} opacity={opacity} clippingPlanes={clip} />;
  return (
    <group>
      <mesh position={mid} quaternion={q} castShadow={shadow && !basic && !tr}><cylinderGeometry args={[r, r, len, n, 1, true]} />{mat}</mesh>
      <mesh position={B} castShadow={shadow && !basic && !tr}><sphereGeometry args={[r, n, Math.max(6, n - 4)]} />{mat}</mesh>
      <mesh position={A} castShadow={shadow && !basic && !tr}><sphereGeometry args={[r, n, Math.max(6, n - 4)]} />{mat}</mesh>
    </group>
  );
};
const LIMB = 5.6, TORSO = 7.4, HEAD = 15;
const Figure3D: React.FC<{ pose: Pose; look: Look; f: number; tremble?: number; z?: number }> = ({ pose, look, f, tremble = 0, z = 0 }) => {
  const clip = useClip();
  const jit = (a: number, b: number) => (tremble > 0.05 ? Math.sin(f * a + b) * tremble : 0);
  const sh = (v: [number, number] | undefined, k: number): [number, number] | undefined => (v ? [v[0] + jit(2.9, k), v[1] + jit(3.7, k + 1)] : v);
  const j = joints(tremble > 0.05 ? { ...pose, armF: sh(pose.armF, 1), armB: sh(pose.armB, 2), legF: sh(pose.legF, 3), legB: sh(pose.legB, 4) } : pose);
  const zf = z + 7, zb = z - 7, n = look.lite ? 8 : 12;
  const p = (q: number[], zz: number) => V(q[0], q[1], zz);
  const op = look.op ?? 1;
  const parts = (r: (x: number) => number, props: Omit<React.ComponentProps<typeof Seg>, "a" | "b" | "r">) => (
    <>
      <Seg a={p(j.sh, zb)} b={p(j.aB.e, zb)} r={r(LIMB)} {...props} /><Seg a={p(j.aB.e, zb)} b={p(j.aB.h, zb)} r={r(LIMB)} {...props} />
      <Seg a={p(j.hip, zb)} b={p(j.lB.k, zb)} r={r(LIMB)} {...props} /><Seg a={p(j.lB.k, zb)} b={p(j.lB.ft, zb)} r={r(LIMB)} {...props} />
      <Seg a={p(j.hip, z)} b={p(j.sh, z)} r={r(TORSO)} {...props} />
      <Seg a={p(j.hip, zf)} b={p(j.lF.k, zf)} r={r(LIMB)} {...props} /><Seg a={p(j.lF.k, zf)} b={p(j.lF.ft, zf)} r={r(LIMB)} {...props} />
      <Seg a={p(j.sh, zf)} b={p(j.aF.e, zf)} r={r(LIMB)} {...props} /><Seg a={p(j.aF.e, zf)} b={p(j.aF.h, zf)} r={r(LIMB)} {...props} />
    </>
  );
  const headPos = p(j.head, z);
  return (
    <group>
      {look.rimW > 0 && parts((x) => x + look.rimW, { color: look.rim, basic: true, side: THREE.BackSide, opacity: op, shadow: false, n })}
      {look.rimW > 0 && <mesh position={headPos}><sphereGeometry args={[HEAD + look.rimW, 18, 12]} /><meshBasicMaterial color={look.rim} side={THREE.BackSide} transparent={op < 1} opacity={op} clippingPlanes={clip} depthWrite={op >= 1} /></mesh>}
      {parts((x) => x, { color: look.body, emissive: look.emissive, ei: look.ei, opacity: op, n, shadow: !look.lite })}
      <mesh position={headPos} castShadow={op >= 1 && !look.lite}><sphereGeometry args={[HEAD, look.lite ? 12 : 18, look.lite ? 8 : 12]} /><meshStandardMaterial color={look.head ?? look.body} emissive={look.emissive ?? "#000000"} emissiveIntensity={look.ei ?? 1} roughness={0.4} transparent={op < 1} opacity={op} clippingPlanes={clip} /></mesh>
      {look.band && (() => {
        const tilt = Math.atan2(j.head[0] - j.sh[0], j.sh[1] - j.head[1]);
        return <mesh position={[headPos[0], headPos[1] + 3, z]} rotation={[Math.PI / 2, 0, -tilt]}><torusGeometry args={[HEAD + 0.8, 2.6, 8, 28]} /><meshBasicMaterial color="#38BDF8" clippingPlanes={clip} /></mesh>;
      })()}
    </group>
  );
};

// ── looks (hero contrast: the two heroes bright and warm, the others dark with harsh rims, the workers neutral grey) ───────
const HERO: Look = { body: "#F4F4F6", head: "#FFFFFF", emissive: "#9FC4E8", ei: 0.22, rim: "#38BDF8", rimW: 4.0, band: true };
const PURPOSE: Look = { body: "#FFF8EA", head: "#FFFFFF", emissive: "#FCD34D", ei: 0.16, rim: "#FCD34D", rimW: 4.4 };
const WORKER: Look = { body: "#9A9EA6", head: "#B4B8BF", rim: "#2A2C31", rimW: 1.6, lite: true };
const dark = (rim: string, extra: Partial<Look> = {}): Look => ({ body: new THREE.Color("#1C1F27").lerp(new THREE.Color(rim), 0.16).getStyle(), rim, rimW: 3.0, ...extra });
const rgbS = (c: string) => `rgb(${c})`;

const Beam3D: React.FC<{ x: number; y: number; z?: number; len: number; rot: number }> = ({ x, y, z = 0, len, rot }) => (
  <group position={V(x, y, z)} rotation={[0, 0, -rot]}>
    <mesh castShadow receiveShadow><boxGeometry args={[len, 16, 42]} /><meshStandardMaterial color="#6A4A30" roughness={0.9} clippingPlanes={useClip()} /></mesh>
    <mesh position={[len / 2 - 6, 0, 0]}><boxGeometry args={[10, 17, 43]} /><meshStandardMaterial color="#2A1A10" emissive="#FF5A1F" emissiveIntensity={0.5} clippingPlanes={useClip()} /></mesh>
  </group>
);
// debris chunks (bricks + broken boards), deterministic
const CHUNKS = (() => { const R = rnd(23); return Array.from({ length: 22 }, () => ({ dx: R(), dy: R(), w: 22 + R() * 30, h: 14 + R() * 20, r: (R() - 0.5) * 1.2, c: R() < 0.6 ? "#7A4A34" : "#5A5048", vx: 0.5 + R(), vy: R() })); })();
const DebrisWall: React.FC<{ t: number }> = ({ t }) => {
  const g = G(1), top = PANEL_TOP[1] + CEIL;
  if (t < BEAT.wall[0]) return null;
  return <group>{CHUNKS.map((c, i) => {
    const restX = lerp(WALL.x0, WALL.x1, c.dx), restY = lerp(g - 8, top + 20, Math.pow(c.dy, 1.2));
    const fallU = win(t, BEAT.wall[0] + c.dy * 0.15, BEAT.wall[1] + c.dy * 0.1);
    let x = restX, y = lerp(top + 6, restY, fallU * fallU), r = c.r * fallU;
    if (t > BEAT.smash[0] + 0.12) { // smashed: flung forward and down to the floor
      const s = win(t, BEAT.smash[0] + 0.12, BEAT.smash[0] + 0.9);
      x = restX + 260 * c.vx * smooth(s); y = lerp(restY, g - c.h / 2, smooth(s)) - 120 * c.vy * Math.sin(Math.PI * s); r = c.r + 3 * s * c.vx;
    }
    return <group key={i} position={V(x, y, -50 + (i % 5) * 24)} rotation={[0, 0, -r]}><mesh castShadow><boxGeometry args={[c.w, c.h, 30]} /><meshStandardMaterial color={c.c} roughness={1} clippingPlanes={useClip()} /></mesh></group>;
  })}</group>;
};
const Rubble: React.FC<{ t: number }> = ({ t }) => {
  const g = G(1);
  if (t < BEAT.cavein[0]) return null;
  return <group>{CHUNKS.map((c, i) => {
    const restX = lerp(RUBBLE.x0, RUBBLE.x1, c.dx), restY = lerp(g - 8, g - DOOR_H + 10, Math.pow(c.dy, 1.1));
    const u = win(t, BEAT.cavein[0] + c.dy * 0.2, BEAT.cavein[1] + c.dy * 0.2), jig = t > BEAT.dig[0] && t < BEAT.slump[0] && c.dx > 0.75 ? 1.5 * Math.sin(t * 19 + i) : 0;
    return <group key={i} position={V(restX + jig, lerp(PANEL_TOP[1] + CEIL, restY, u * u), -60 + (i % 6) * 26)} rotation={[0, 0, -c.r * u]}><mesh castShadow><boxGeometry args={[c.w * 1.1, c.h * 1.1, 34]} /><meshStandardMaterial color={c.c} roughness={1} clippingPlanes={useClip()} /></mesh></group>;
  })}</group>;
};

const Lane: React.FC<{ k: number; t: number; f: number; tx: Tex; children?: React.ReactNode }> = ({ k, t, f, tx, children }) => {
  const clip = useMemo(() => band(PANEL_TOP[k], PANEL_TOP[k] + PANEL_H), [k]);
  const cam = camX(k, t);
  const fig = FIGS[k](t), g = G(k);
  const vis = (x: number) => x > cam - 260 && x < cam + 1340;
  const fj = joints(fig.pose);
  // the nearest fire lights the runner warmly; one fixed light per hallway (no shader recompiles)
  const nearFire = FIRES.reduce((a, b) => (Math.abs(b - fj.hip[0]) < Math.abs(a - fj.hip[0]) ? b : a));
  const flick = 0.85 + 0.15 * noise2D(`lf${k}`, 1, t * 6);
  const others = crowd(k, t), pin = PINNED[k](t);
  const lookOf = (): Look => {
    const c = rgbS(laneColour(k, t));
    if (k === 0) return dark(c, { rimW: 3.2 });
    if (k === 1) return t >= BEAT.mania && t < BEAT.obsBack ? { body: "#07070A", head: "#0B0B0E", rim: "#FF3434", rimW: 4.6, emissive: "#5A0000", ei: 0.4 } : dark(c, { rimW: 3.0 });
    if (k === 2) return HERO;
    const pk = smooth(win(t, BEAT.purpose - 0.25, BEAT.purpose));
    if (pk > 0) return { ...PURPOSE, body: new THREE.Color("#2A2416").lerp(new THREE.Color(PURPOSE.body), pk).getStyle(), ei: 0.16 * pk };
    const gl = fig.glow ?? 0;
    return dark(c, { rimW: 2.8 + 1.4 * gl, emissive: gl > 0 ? "#FCD34D" : undefined, ei: 0.3 * gl });
  };
  const trem = 4.5 * Math.max(fig.strain ?? 0, (fig.rage ?? 0) ** 2 * 0.7);
  return (
    <Clip.Provider value={clip}>
      <group position={[-cam, 0, 0]}>
        <Hallway k={k} t={t} cam={cam} tx={tx} />
        <pointLight position={V(nearFire, g - 90, 40)} intensity={2.6 * flick} distance={700} decay={1} color="#FF8A3D" />
        {others.filter((o) => vis(o.pose.x)).map((o, i) => <Figure3D key={i} pose={o.pose} f={f} look={WORKER} z={o.z ?? -40} />)}
        {!pin.hide && vis(pin.pose.x) && <Figure3D pose={pin.pose} f={f} look={WORKER} z={pin.z ?? -30} />}
        <Figure3D pose={fig.pose} f={f} look={lookOf()} tremble={k === 2 ? 0 : trem} z={fig.z ?? 0} />
        {BEAMS.filter((b) => b.k === k && t >= b.t0).map((b, i) => { const s = beamAt(b, t); return <Beam3D key={i} x={s.x} y={s.y} z={(k === 0 && b.t1 === BEAT.madHit[0] + 0.05 ? 6 : -10) + s.z} len={b.len} rot={s.rot} />; })}
        {BEAMS.filter((b) => b.k === k).map((b, i) => <Dust key={i} x={b.x} y={g} at={b.t1} t={t} seed={k * 7 + i} />)}
        {children}
      </group>
    </Clip.Provider>
  );
};

const Cam: React.FC = () => {
  const { camera, gl } = useThree();
  const c = camera as THREE.PerspectiveCamera;
  c.fov = FOV; c.aspect = 1080 / 1920; c.near = 100; c.far = 4000;
  c.position.set(540, -960, D); c.lookAt(540, -960, 0); c.updateProjectionMatrix(); c.updateMatrixWorld();
  gl.localClippingEnabled = true;
  gl.shadowMap.type = THREE.PCFSoftShadowMap;
  return null;
};

const Scene3D: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const tx = useTextures();
  const dis = FIGS[2](t), mot = FIGS[3](t), obs = FIGS[1](t);
  const dj = joints(dis.pose), mj = joints(mot.pose), oj = joints(obs.pose);
  const trapped = TRAPPED(t), plank = plankAt(t), slab = slabAt(t);
  const dark2 = Math.max(bumpK(t, BEAT.dark[0], BEAT.dark[1]) * 0.9, 0);
  const flash4 = Math.max(0, 1 - Math.abs(t - BEAT.purpose - 0.12) / 0.45);
  const plankLen = Math.hypot(plank.a[0] - plank.b[0], plank.a[1] - plank.b[1]), plankRot = Math.atan2(plank.a[1] - plank.b[1], plank.a[0] - plank.b[0]);
  const isMania = t >= BEAT.mania && t < BEAT.obsBack;
  return (
    <group>
      <ambientLight intensity={0.42} color="#C9A890" />
      <hemisphereLight args={["#FFB98A", "#1A1210", 0.4]} />
      <directionalLight position={[540 - 380, -960 + 520, 1500]} intensity={1.25} color="#FFE6D0" castShadow
        shadow-mapSize-width={2048} shadow-mapSize-height={4096} shadow-camera-left={-640} shadow-camera-right={640} shadow-camera-top={1100} shadow-camera-bottom={-1100}
        shadow-camera-near={200} shadow-camera-far={3400} shadow-bias={-0.0004} shadow-normalBias={0.6}>
        <object3D attach="target" position={[540, -960, 0]} />
      </directionalLight>
      <Box x0={-400} x1={1480} y0={-400} y1={2320} z0={ZB - 300} z1={ZB - 280} color="#050404" basic />
      {[PANEL_TOP[0] - 16, ...PANEL_TOP.map((y) => y + PANEL_H)].map((y, i) => <Box key={i} x0={-80} x1={1160} y0={y} y1={y + 16} z0={ZB} z1={ZF + 6} color="#0A0807" />)}

      {/* P1 — MADNESS */}
      <Lane k={0} t={t} f={f} tx={tx}><Ring x={X_EXIT + 40} y={G(0) - 90} at={BEAT.madOut} t={t} size={0.8} color="#BEF264" dur={0.5} /></Lane>
      {/* P2 — OBSESSION → MANIA → OBSESSION: the debris, the dark, the caved-in doorway with a worker trapped inside */}
      <Lane k={1} t={t} f={f} tx={tx}>
        <DebrisWall t={t} />
        <Dust x={(WALL.x0 + WALL.x1) / 2} y={G(1)} at={BEAT.wall[1]} t={t} seed={31} scale={1.1} />
        <Dust x={(WALL.x0 + WALL.x1) / 2} y={G(1)} at={BEAT.smash[0] + 0.1} t={t} seed={33} scale={1.2} />
        {!trapped.hide && <Figure3D pose={trapped.pose} f={f} look={WORKER} z={trapped.z ?? -30} />}
        <Rubble t={t} />
        <Dust x={X_EXIT - 40} y={G(1)} at={BEAT.cavein[0] + 0.2} t={t} seed={35} scale={1.2} />
        <pointLight position={V(oj.sh[0], oj.sh[1] - 10, 90)} intensity={isMania ? 2.6 * (0.85 + 0.15 * Math.sin(f / 2.4)) : 0.9 * (obs.rage ?? 0)} distance={340} decay={1} color="#FF2A2A" />
        <Ring x={oj.sh[0]} y={oj.sh[1] + 20} at={BEAT.mania - 0.1} t={t} size={0.8} color="#FF3434" />
        <Ring x={X_EXIT + 40} y={G(1) - 90} at={BEAT.maniaOut} t={t} size={0.8} color="#FCA5A5" dur={0.5} />
        <mesh position={V(oj.hip[0], PANEL_TOP[1] + PANEL_H / 2, ZF + 30)}><planeGeometry args={[2600, PANEL_H + 20]} /><meshBasicMaterial color="#000000" transparent opacity={dark2} depthWrite={false} clippingPlanes={band(PANEL_TOP[1], PANEL_TOP[1] + PANEL_H)} /></mesh>
        {dark2 > 0.05 && <Figure3D pose={obs.pose} f={f} look={{ body: "#050506", head: "#050506", rim: "#FF3434", rimW: 4.6, op: 1 }} z={ZF + 40} tremble={3} />}
      </Lane>
      {/* P3 — DISCIPLINE (the hero): the plank lever, the carry */}
      <Lane k={2} t={t} f={f} tx={tx}>
        <group position={V((plank.a[0] + plank.b[0]) / 2, (plank.a[1] + plank.b[1]) / 2 - 3, 14)} rotation={[0, 0, -plankRot]}><mesh castShadow><boxGeometry args={[Math.max(100, plankLen + 10), 7, 26]} /><meshStandardMaterial color="#9A6B3F" roughness={0.9} clippingPlanes={band(PANEL_TOP[2], PANEL_TOP[2] + PANEL_H)} /></mesh></group>
        <pointLight position={V(dj.sh[0] + 20, dj.sh[1] - 40, 120)} intensity={1.5} distance={340} decay={1} color="#BDE9FF" />
        <Ring x={X_EXIT + 40} y={G(2) - 100} at={BEAT.disOut} t={t} size={1.0} color="#7DD3FC" dur={0.6} />
      </Lane>
      {/* P4 — MOTIVATION → PURPOSE: the flash, the slab it holds up */}
      <Lane k={3} t={t} f={f} tx={tx}>
        <group position={V(slab.x, slab.y, -20)} rotation={[0, 0, -slab.rot]}><mesh castShadow receiveShadow><boxGeometry args={[SLAB.w, SLAB.h, 60]} /><meshStandardMaterial color="#6C6660" roughness={1} clippingPlanes={band(PANEL_TOP[3], PANEL_TOP[3] + PANEL_H)} /></mesh></group>
        <pointLight position={V(mj.sh[0], mj.sh[1] - 10, 100)} intensity={t >= BEAT.purpose ? 1.3 : 1.2 * (mot.glow ?? 0)} distance={420} decay={1} color="#FFD27A" />
        <Ring x={mj.sh[0]} y={mj.sh[1] + 10} at={BEAT.purpose - 0.05} t={t} size={1.0} color="#FDE68A" dur={0.6} />
        <Ring x={SLAB.x} y={G(3) - 200} at={BEAT.slab[1]} t={t} size={0.9} color="#FFFFFF" dur={0.45} />
        <Dust x={SLAB.x} y={G(3) - 190} at={BEAT.slab[1]} t={t} seed={41} scale={0.9} />
        {saveTimes().map((s, i) => <Ring key={i} x={SLAB_FAR + 30} y={G(3) - 110} at={s} t={t} size={0.45} color="#FDE68A" dur={0.4} />)}
        <mesh position={V(mj.hip[0], PANEL_TOP[3] + PANEL_H / 2, ZF + 30)}><planeGeometry args={[2600, PANEL_H + 20]} /><meshBasicMaterial color="#FFF6DA" transparent opacity={0.5 * flash4} depthWrite={false} clippingPlanes={band(PANEL_TOP[3], PANEL_TOP[3] + PANEL_H)} /></mesh>
      </Lane>
    </group>
  );
};
const bumpK = (t: number, a: number, b: number) => Math.sin(Math.PI * win(t, a, b));

export const Fire3D: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 60, f = frame / 2;
  return (
    <AbsoluteFill style={{ backgroundColor: "#050404" }}>
      <ThreeCanvas width={FIRE3D.w} height={FIRE3D.h} shadows flat camera={{ fov: FOV, position: [540, -960, D], near: 100, far: 4000 }} gl={{ antialias: true, preserveDrawingBuffer: true, localClippingEnabled: true } as never}>
        <Cam />
        <Scene3D t={t} f={f} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
