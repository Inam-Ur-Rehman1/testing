import React, { createContext, useContext, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { noise2D } from "@remotion/noise";
import { joints, type Pose } from "../../src/templates/viral/rig";
import {
  BEAT, CEIL, COLORS2, CRACK_W, CRACK_X, CROWN_REST, END, G, MOUTH_H, MOUTH_X, PANEL_H, PANEL_TOP,
  changeK, discipline, exitLight, instinct, rubbleOf, RUBBLE_X, OBS_X, UI_MEET, laneColour, motivation, obsession, shadowOf, type Fig,
} from "../../src/templates/race/Cave";
import { clamp, lerp, smooth } from "../../src/templates/race/spec";

// Cave, full 3D (owner rule: every character and the whole set in 3D): the four passages (rock back walls, ceilings with
// stalactites, floor slabs with the shared crack, the exit tunnel and the rubble of passage 4), the four figures, the shadows, the flame,
// the crown, dust, smoke and daylight are Three.js geometry under ONE locked perspective camera (the fixed 1× wide; no zoom, no
// cuts). The choreography is src/templates/race/Cave.tsx (the same pose functions and beats), so the flat labels / status
// tags / HUD that production draws on top line up exactly: the camera's z = 0 plane maps 1:1 onto the 1080×1920 screen. WebGL
// runs only here (SwiftShader, --gl=swangle); bake-cave.sh bakes this to public/race/cave-3d.mp4, which production plays.
export const CAVE3D = { w: 1080, h: 1920, frames: Math.round(END * 60) } as const;
const D = 1450, FOV = (2 * Math.atan(960 / D) * 180) / Math.PI;
const ZB = -130, ZF = 80; // back wall / front edge of every slab
const win = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
type V3 = [number, number, number];
const V = (x: number, y: number, z = 0): V3 => [x, -y, z]; // screen (x, y) → world
const rnd = (seed: number) => { let s = seed * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; };

const Clip = createContext<THREE.Plane[] | undefined>(undefined);
const useClip = () => useContext(Clip);
// planes through the camera, so the band is exact on screen at every depth
const band = (y0: number, y1: number) => {
  const C = new THREE.Vector3(540, -960, D);
  const plane = (y: number, inside: number) => {
    const p = new THREE.Plane().setFromCoplanarPoints(C, new THREE.Vector3(0, -y, 0), new THREE.Vector3(1080, -y, 0));
    if (p.distanceToPoint(new THREE.Vector3(540, -inside, 0)) < 0) p.negate();
    return p;
  };
  return [plane(y0, (y0 + y1) / 2), plane(y1, (y0 + y1) / 2)];
};

const Box: React.FC<{ x0: number; x1: number; y0: number; y1: number; z0?: number; z1?: number; color?: string; map?: THREE.Texture; emissive?: string; ei?: number; rough?: number; metal?: number; cast?: boolean; opacity?: number; basic?: boolean }> = ({ x0, x1, y0, y1, z0 = ZB, z1 = ZF, color = "#ffffff", map, emissive, ei = 1, rough = 0.9, metal = 0, cast = true, opacity = 1, basic = false }) => {
  const clip = useClip();
  if (x1 - x0 < 0.01 || y1 - y0 < 0.01) return null;
  const tr = opacity < 1;
  return (
    <mesh position={V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)} castShadow={cast && !basic && !tr} receiveShadow={!basic}>
      <boxGeometry args={[x1 - x0, y1 - y0, z1 - z0]} />
      {basic
        ? <meshBasicMaterial color={color} map={map} transparent={tr} opacity={opacity} clippingPlanes={clip} depthWrite={!tr} />
        : <meshStandardMaterial color={color} map={map} emissive={emissive ?? "#000000"} emissiveIntensity={ei} roughness={rough} metalness={metal} transparent={tr} opacity={opacity} clippingPlanes={clip} />}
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
const useTextures = () => useMemo(() => {
  const R = rnd(5);
  return {
    rock: canvasTex(256, 128, (c) => {
      c.fillStyle = "#9A9AA0"; c.fillRect(0, 0, 256, 128);
      for (let i = 0; i < 160; i++) { const v = 90 + Math.floor(R() * 90); c.fillStyle = `rgba(${v},${v},${v + 6},0.55)`; c.beginPath(); c.ellipse(R() * 256, R() * 128, 6 + R() * 22, 4 + R() * 12, R() * 3, 0, 7); c.fill(); }
      c.strokeStyle = "rgba(30,30,36,0.5)"; c.lineWidth = 1.5;
      for (let i = 0; i < 18; i++) { c.beginPath(); let x = R() * 256, y = R() * 128; c.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (R() - 0.5) * 40; y += R() * 24; c.lineTo(x, y); } c.stroke(); }
    }, 4, 1),
    floor: canvasTex(128, 64, (c) => {
      c.fillStyle = "#8C8C92"; c.fillRect(0, 0, 128, 64);
      for (let i = 0; i < 300; i++) { const v = 70 + Math.floor(R() * 80); c.fillStyle = `rgb(${v},${v},${v + 4})`; c.fillRect(R() * 128, R() * 64, 2 + R() * 3, 2 + R() * 2); }
    }, 10, 1),
    day: canvasTex(256, 16, (c) => {
      const g = c.createLinearGradient(0, 0, 256, 0);
      g.addColorStop(0, "rgba(255,236,190,0)"); g.addColorStop(0.55, "rgba(255,240,205,0.65)"); g.addColorStop(1, "rgba(255,250,235,1)");
      c.fillStyle = g; c.fillRect(0, 0, 256, 16);
    }),
    fog: canvasTex(128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, "rgba(255,255,255,0.9)"); g.addColorStop(0.5, "rgba(255,255,255,0.35)"); g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    }),
  };
}, []);

// ── the passages (identical in all four: the equal starting rules) ────────────────────────────────────────────────────
const TONES = ["#5C4430", "#2C3E60", "#5A2E48", "#28524F"];
const STALACTITES = (() => { const R = rnd(17); return Array.from({ length: 16 }, (_, i) => ({ x: 40 + i * 64 + R() * 30, h: 18 + R() * 46, r: 7 + R() * 9, z: -110 + R() * 150 })); })();
const WALL_ROCKS = [{ x: 330, y: 130, r: 38 }, { x: 610, y: 95, r: 30 }, { x: 180, y: 190, r: 26 }, { x: 760, y: 150, r: 26 }];
const FLOOR_ROCKS = [{ x: 260, r: 9 }, { x: 545, r: 11 }, { x: 330, r: 7 }, { x: 700, r: 8 }, { x: 140, r: 10 }];
// the rubble that the fight in passage 4 brings down over its own tunnel: falls from the lintel, then lies still for good
const RUBBLE = [{ x: 790, y: 40, r: 48 }, { x: 860, y: 45, r: 55 }, { x: 935, y: 50, r: 60 }, { x: 777, y: 118, r: 40 }, { x: 838, y: 130, r: 50 }, { x: 905, y: 145, r: 55 },
  { x: 800, y: 182, r: 34 }, { x: 870, y: 196, r: 40 }, { x: 950, y: 188, r: 45 }, { x: 1010, y: 70, r: 60 }, { x: 1010, y: 175, r: 50 }];
const Rubble: React.FC<{ t: number; g: number }> = ({ t, g }) => {
  const tx = useTextures();
  if (t < BEAT.collapse[0]) return null;
  return <group>{RUBBLE.map((r, i) => {
    const t0 = BEAT.collapse[0] + 0.05 * (RUBBLE.length - 1 - i), u = clamp((t - t0) / 0.42);
    const y0 = g - MOUTH_H - 20, y1 = g - r.y, y = lerp(y0, y1, u * u) - (u >= 1 ? 4 * Math.max(0, Math.sin(Math.PI * clamp((t - t0 - 0.42) / 0.18))) : 0);
    const give = t > BEAT.uiPush[0] && t < BEAT.uiBack[0] && r.x < 820 ? 1.6 * Math.max(0, Math.sin(2 * Math.PI * 0.8 * (t - BEAT.uiPush[0]))) : 0;
    return <mesh key={i} position={V(r.x + give + (r.x - 742) * 0, y, 10 + (i % 3) * 12)} rotation={[0.4 * i, 0.7 * i + 1.6 * u, 0.3 * i]} castShadow receiveShadow>
      <dodecahedronGeometry args={[r.r, 0]} /><meshStandardMaterial color="#5E574F" map={tx.rock} roughness={0.95} flatShading />
    </mesh>;
  })}</group>;
};
const Passage: React.FC<{ k: number; t: number }> = ({ k, t }) => {
  const tx = useTextures();
  const top = PANEL_TOP[k], g = G(k), bot = top + PANEL_H;
  const c0 = CRACK_X - CRACK_W / 2, c1 = CRACK_X + CRACK_W / 2;
  const lane = new THREE.Color(`rgb(${laneColour(k, t)})`);
  const day = exitLight(k, t);
  return (
    <group>
      {/* back wall: rock, tinted by the lane's glow; dark round rocks set into it */}
      <Box x0={-80} x1={1160} y0={top} y1={bot} z0={ZB - 10} z1={ZB} color={TONES[k]} map={tx.rock} rough={1} />
      {WALL_ROCKS.map((r, i) => <mesh key={i} position={V(r.x, top + r.y, ZB)} receiveShadow><sphereGeometry args={[r.r, 18, 12]} /><meshStandardMaterial color="#0E0F13" roughness={1} /></mesh>)}
      {/* coloured cave fog behind the figure's lane */}
      <mesh position={V(470, top + 150, ZB + 4)}><planeGeometry args={[1200, 300]} /><meshBasicMaterial map={tx.fog} color={lane} transparent opacity={0.3} depthWrite={false} /></mesh>
      {/* ceiling slab + stalactites (the crack shows in it too: it comes down from the passage above) */}
      <Box x0={-80} x1={c0} y0={top} y1={top + CEIL} color="#17181D" map={tx.rock} />
      <Box x0={c1} x1={1160} y0={top} y1={top + CEIL} color="#17181D" map={tx.rock} />
      <Box x0={c0} x1={c1} y0={top} y1={top + CEIL} z0={ZB} z1={-60} color="#07080A" />
      {STALACTITES.filter((s) => Math.abs(s.x - CRACK_X) > 30 && s.x < MOUTH_X + 20).map((s, i) => (
        <mesh key={i} position={V(s.x, top + CEIL + s.h / 2 - 2, s.z)} rotation={[Math.PI, 0, 0]} castShadow><coneGeometry args={[s.r, s.h, 7]} /><meshStandardMaterial color="#26272E" roughness={0.95} /></mesh>
      ))}
      {/* floor slab with the crack (x 412–448): open all the way through to the passage below */}
      <Box x0={-80} x1={c0} y0={g} y1={bot} color="#3E3F46" map={tx.floor} />
      <Box x0={c1} x1={1160} y0={g} y1={bot} color="#3E3F46" map={tx.floor} />
      <Box x0={c0} x1={c1} y0={g} y1={bot} z0={ZB} z1={-60} color="#050506" />
      {FLOOR_ROCKS.map((r, i) => <mesh key={i} position={V(r.x, g - r.r * 0.5, 40 - i * 18)} castShadow><dodecahedronGeometry args={[r.r, 0]} /><meshStandardMaterial color="#4A4B52" roughness={1} /></mesh>)}
      {/* the exit: the passage narrows into a low tunnel under a rock lintel at x 830; daylight at its far end */}
      <Box x0={MOUTH_X} x1={1160} y0={top} y1={g - MOUTH_H} color="#202128" map={tx.rock} />
      <Box x0={MOUTH_X - 6} x1={1160} y0={g - MOUTH_H} y1={g} z0={ZB - 10} z1={ZB} color="#2B2C33" map={tx.rock} />
      <Box x0={880} x1={1160} y0={g - MOUTH_H + 4} y1={g} z0={ZB + 1} z1={ZB + 3} color="#FFF4D8" map={tx.day} basic opacity={0.04 + 0.95 * day} />
      {/* the thin line of daylight at the tunnel's far end (the same in all four passages) */}
      <Box x0={1046} x1={1054} y0={g - MOUTH_H + 30} y1={g - 6} z0={ZB + 2} z1={ZB + 4} color="#FFF3D0" basic opacity={0.75} />
      <mesh position={V(1050, g - 100, ZB + 5)}><planeGeometry args={[70, 220]} /><meshBasicMaterial map={tx.fog} color="#FFE3A8" transparent opacity={0.35} depthWrite={false} /></mesh>
      {day > 0.01 && <pointLight position={V(990, g - 110, 60)} intensity={4.5 * day} distance={900} decay={0.9} color="#FFE7B8" />}
      {day > 0.01 && <mesh position={V(760, g - 100, ZB + 6)}><planeGeometry args={[700, 260]} /><meshBasicMaterial map={tx.fog} color="#FFE9C2" transparent opacity={0.45 * day} depthWrite={false} /></mesh>}
      {k === 3 && <Rubble t={t} g={g} />}
    </group>
  );
};

// ── the figures: a shared 3D stickman rig (capsule limbs, sphere joints and head) driven by the choreography's poses ──────
const UP = new THREE.Vector3(0, 1, 0);
type Look = { body: string; rim: string; rimW: number; emissive?: string; ei?: number; head?: string; band?: boolean; op?: number };
const Seg: React.FC<{ a: V3; b: V3; r: number; color: string; emissive?: string; ei?: number; basic?: boolean; side?: THREE.Side; opacity?: number; shadow?: boolean }> = ({ a, b, r, color, emissive, ei = 1, basic, side = THREE.FrontSide, opacity = 1, shadow = true }) => {
  const clip = useClip();
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = Math.max(0.01, d.length());
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize());
  const mid = A.clone().add(B).multiplyScalar(0.5);
  const tr = opacity < 1;
  const mat = basic
    ? <meshBasicMaterial color={color} side={side} transparent={tr} opacity={opacity} clippingPlanes={clip} depthWrite={!tr} />
    : <meshStandardMaterial color={color} emissive={emissive ?? "#000000"} emissiveIntensity={ei} roughness={0.38} metalness={0.1} transparent={tr} opacity={opacity} clippingPlanes={clip} />;
  return (
    <group>
      <mesh position={mid} quaternion={q} castShadow={shadow && !basic && !tr}><cylinderGeometry args={[r, r, len, 14, 1, true]} />{mat}</mesh>
      <mesh position={B} castShadow={shadow && !basic && !tr}><sphereGeometry args={[r, 14, 10]} />{mat}</mesh>
      <mesh position={A} castShadow={shadow && !basic && !tr}><sphereGeometry args={[r, 14, 10]} />{mat}</mesh>
    </group>
  );
};
const LIMB = 5.6, TORSO = 7.4, HEAD = 15;
const Figure3D: React.FC<{ pose: Pose; look: Look; f: number; tremble?: number; z?: number }> = ({ pose, look, f, tremble = 0, z = 0 }) => {
  const clip = useClip();
  const jit = (a: number, b: number) => (tremble > 0.05 ? Math.sin(f * a + b) * tremble : 0);
  const sh = (v: [number, number] | undefined, k: number): [number, number] | undefined => (v ? [v[0] + jit(2.9, k), v[1] + jit(3.7, k + 1)] : v);
  const j = joints(tremble > 0.05 ? { ...pose, armF: sh(pose.armF, 1), armB: sh(pose.armB, 2), legF: sh(pose.legF, 3), legB: sh(pose.legB, 4) } : pose);
  const zf = z + 7, zb = z - 7;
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
      {parts((x) => x + look.rimW, { color: look.rim, basic: true, side: THREE.BackSide, opacity: op, shadow: false })}
      <mesh position={headPos}><sphereGeometry args={[HEAD + look.rimW, 20, 14]} /><meshBasicMaterial color={look.rim} side={THREE.BackSide} transparent={op < 1} opacity={op} clippingPlanes={clip} depthWrite={op >= 1} /></mesh>
      {parts((x) => x, { color: look.body, emissive: look.emissive, ei: look.ei, opacity: op })}
      <mesh position={headPos} castShadow={op >= 1}><sphereGeometry args={[HEAD, 20, 14]} /><meshStandardMaterial color={look.head ?? look.body} emissive={look.emissive ?? "#000000"} emissiveIntensity={look.ei ?? 1} roughness={0.4} transparent={op < 1} opacity={op} clippingPlanes={clip} /></mesh>
      {look.band && (() => {
        const tilt = Math.atan2(j.head[0] - j.sh[0], j.sh[1] - j.head[1]);
        return <mesh position={[headPos[0], headPos[1] + 3, z]} rotation={[Math.PI / 2, 0, -tilt]}><torusGeometry args={[HEAD + 0.8, 2.6, 8, 28]} /><meshBasicMaterial color="#38BDF8" clippingPlanes={clip} /></mesh>;
      })()}
    </group>
  );
};
const headOf = (p: Pose) => joints(p).head;
const chestOf = (p: Pose) => { const j = joints(p); return [(j.sh[0] * 2 + j.hip[0]) / 3, (j.sh[1] * 2 + j.hip[1]) / 3]; };

// ── effects ────────────────────────────────────────────────────────────────────────────────────────────────────────────
const Embers: React.FC<{ pose: Pose; t: number; k: number; seed: number; z?: number }> = ({ pose, t, k, seed, z = 0 }) => {
  const clip = useClip();
  if (k < 0.03) return null;
  const j = joints(pose), src = [j.head, j.sh, j.hip, j.aF.h, j.aB.h, j.lF.k];
  const R = rnd(seed);
  return <group>{Array.from({ length: 16 }, (_, i) => {
    const life = 0.8 + R() * 0.5, ph = ((t + R() * 3) / life) % 1, s = src[i % src.length], dx = (R() - 0.5) * 30 + 10 * Math.sin(t * 3 + i);
    return <mesh key={i} position={V(s[0] + dx, s[1] - 70 * ph, z + 10 + R() * 20)}><sphereGeometry args={[2.2 + 2 * (1 - ph), 6, 5]} /><meshBasicMaterial color={i % 3 ? "#FDBA74" : "#FDE68A"} transparent opacity={Math.min(1, k) * (1 - ph)} depthWrite={false} clippingPlanes={clip} /></mesh>;
  })}</group>;
};
const Smoke: React.FC<{ x: number; y: number; t: number; k: number; seed: number; spread?: number }> = ({ x, y, t, k, seed, spread = 60 }) => {
  const clip = useClip();
  if (k < 0.02) return null;
  const R = rnd(seed);
  return <group>{Array.from({ length: 10 }, (_, i) => {
    const life = 1.2 + R(), ph = ((t + R() * 4) / life) % 1, dx = (R() - 0.5) * spread;
    return <mesh key={i} position={V(x + dx + 10 * Math.sin(t + i), y - 90 * ph, -20 + R() * 50)}><sphereGeometry args={[(10 + 16 * ph) * (0.7 + 0.6 * R()), 10, 8]} /><meshBasicMaterial color="#020203" transparent opacity={0.5 * k * (1 - ph)} depthWrite={false} clippingPlanes={clip} /></mesh>;
  })}</group>;
};
const Dust: React.FC<{ x: number; y: number; at: number; t: number; seed: number; scale?: number }> = ({ x, y, at, t, seed, scale = 0.7 }) => {
  const clip = useClip();
  const u = (t - at) / 0.6;
  if (u < 0 || u > 1) return null;
  const R = rnd(seed);
  return <group>{Array.from({ length: 8 }, (_, i) => {
    const a = R() * Math.PI, sp = (30 + R() * 60) * scale, r0 = (10 + R() * 10) * scale;
    return <mesh key={i} position={V(x + Math.cos(a) * sp * u * (R() < 0.5 ? -1 : 1), y - 6 - Math.sin(a) * sp * 0.5 * u, -20 + R() * 60)}><sphereGeometry args={[r0 * (0.6 + 1.6 * u), 10, 8]} /><meshStandardMaterial color="#7d7f86" transparent opacity={0.5 * (1 - u)} depthWrite={false} clippingPlanes={clip} /></mesh>;
  })}</group>;
};
const Ring: React.FC<{ x: number; y: number; at: number; t: number; size?: number; color?: string; dur?: number; z?: number }> = ({ x, y, at, t, size = 0.6, color = "#FFFFFF", dur = 0.45, z = 20 }) => {
  const clip = useClip();
  const u = (t - at) / dur;
  if (u < 0 || u > 1) return null;
  return <mesh position={V(x, y, z)}><torusGeometry args={[(20 + 130 * u) * size, (6 - 4 * u) * size, 8, 40]} /><meshBasicMaterial color={color} transparent opacity={1 - u} depthWrite={false} clippingPlanes={clip} /></mesh>;
};
const Crown: React.FC<{ t: number; head: number[] }> = ({ t, head }) => {
  const u = win(t, BEAT.crown[0], BEAT.crown[1]);
  const x = t < BEAT.crown[0] ? head[0] + 2 : lerp(head[0] + 2, CROWN_REST[0], smooth(u));
  const y = t < BEAT.crown[0] ? head[1] - 20 : lerp(head[1] - 20, CROWN_REST[1], u * u) - 30 * Math.sin(Math.PI * u);
  const rot = t < BEAT.crown[0] ? 0.15 : 0.15 + 2.6 * smooth(u);
  return (
    <group position={V(x, y, 0)} rotation={[0, 0, -rot]}>
      <mesh castShadow><cylinderGeometry args={[13, 15, 9, 18, 1, true]} /><meshStandardMaterial color="#E8B923" metalness={0.85} roughness={0.25} side={THREE.DoubleSide} emissive="#6B4E00" emissiveIntensity={0.4} /></mesh>
      {[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 13, 9, Math.sin(a) * 13]}><coneGeometry args={[3.6, 10, 6]} /><meshStandardMaterial color="#E8B923" metalness={0.85} roughness={0.25} /></mesh>; })}
    </group>
  );
};

// ── the whole scene ────────────────────────────────────────────────────────────────────────────────────────────────────
const Cam: React.FC = () => {
  const { camera, gl } = useThree();
  const c = camera as THREE.PerspectiveCamera;
  c.fov = FOV; c.aspect = 1080 / 1920; c.near = 100; c.far = 4000;
  c.position.set(540, -960, D); c.lookAt(540, -960, 0); c.updateProjectionMatrix(); c.updateMatrixWorld();
  gl.localClippingEnabled = true;
  gl.shadowMap.type = THREE.PCFSoftShadowMap;
  return null;
};
const HERO: Look = { body: "#F4F4F6", head: "#FFFFFF", emissive: "#9FC4E8", ei: 0.22, rim: "#38BDF8", rimW: 4.0, band: true };
const dark = (rim: string, extra: Partial<Look> = {}): Look => ({ body: new THREE.Color("#1C1F27").lerp(new THREE.Color(rim), 0.16).getStyle(), rim, rimW: 3.0, ...extra });
const rgbS = (c: string) => `rgb(${c})`;

const Scene3D: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const mot = motivation(t), dis = discipline(t), obs = obsession(t), ins = instinct(t);
  const sh2 = shadowOf(1, t), sh4 = shadowOf(3, t);
  const clip3 = useMemo(() => band(PANEL_TOP[3], PANEL_TOP[3] + PANEL_H), []);
  const clip34 = useMemo(() => band(PANEL_TOP[2], PANEL_TOP[3] + PANEL_H), []);
  const trem = (fig: Fig) => 4.5 * Math.max(fig.strain ?? 0, (fig.rage ?? 0) ** 2 * 0.7);
  // DETERMINATION: dark + yellow rim → bright warm-white with an orange flame rim (the hero side of the change)
  const k0 = changeK(0, t);
  const motLook: Look = k0 < 0.02
    ? dark(rgbS(laneColour(0, t)), { rimW: 2.4, op: mot.dim ?? 1 })
    : { body: new THREE.Color("#2A2416").lerp(new THREE.Color("#FFF1E2"), k0).getStyle(), head: new THREE.Color("#2A2416").lerp(new THREE.Color("#FFFFFF"), k0).getStyle(), rim: "#FB923C", rimW: 2.4 + 1.4 * k0, emissive: "#FB923C", ei: 0.18 * k0 * (mot.flame ?? 1), op: mot.dim ?? 1 };
  const k2 = changeK(2, t), k3 = changeK(3, t);
  const obsRim = new THREE.Color(rgbS(laneColour(2, t))).lerp(new THREE.Color("#FFD1E8"), 0.35 * k2 * (0.7 + 0.3 * Math.sin(t * 13)));
  const insRim = new THREE.Color(rgbS(laneColour(3, t))).lerp(new THREE.Color("#FFFFFF"), 0.4 * k3 * (0.7 + 0.3 * Math.sin(t * 9)));
  const flash3 = Math.max(0, 1 - Math.abs(t - BEAT.ui) / 0.25);
  const shadowLook = (op: number): Look => ({ body: "#030304", head: "#030304", rim: "#4B5060", rimW: 1.8, op });
  const motInP2 = t >= BEAT.drop[0];
  const mj = joints(mot.pose), dj = joints(dis.pose);
  const day1 = exitLight(1, t);
  return (
    <group>
      <ambientLight intensity={0.36} color="#9AA6C0" />
      <hemisphereLight args={["#8EA2C6", "#1A1410", 0.45]} />
      <directionalLight position={[540 - 380, -960 + 520, 1500]} intensity={1.5} color="#E9EEFF" castShadow
        shadow-mapSize-width={2048} shadow-mapSize-height={4096} shadow-camera-left={-640} shadow-camera-right={640} shadow-camera-top={1100} shadow-camera-bottom={-1100}
        shadow-camera-near={200} shadow-camera-far={3400} shadow-bias={-0.0004} shadow-normalBias={0.6}>
        <object3D attach="target" position={[540, -960, 0]} />
      </directionalLight>
      {/* the void around the stack + the rock bands between passages (each with the same crack) */}
      <Box x0={-400} x1={1480} y0={-400} y1={2320} z0={ZB - 60} z1={ZB - 40} color="#040406" basic />
      {[PANEL_TOP[0] - 16, ...PANEL_TOP.map((y) => y + PANEL_H)].map((y, i) => (
        <group key={i}>
          <Box x0={-80} x1={CRACK_X - CRACK_W / 2} y0={y} y1={y + 16} z0={ZB} z1={ZF + 6} color="#0A0A0D" />
          <Box x0={CRACK_X + CRACK_W / 2} x1={1160} y0={y} y1={y + 16} z0={ZB} z1={ZF + 6} color="#0A0A0D" />
          <Box x0={CRACK_X - CRACK_W / 2} x1={CRACK_X + CRACK_W / 2} y0={y} y1={y + 16} z0={ZB} z1={-60} color="#030304" />
        </group>
      ))}
      {[0, 1, 2, 3].map((k) => <Passage key={k} k={k} t={t} />)}
      {/* P1 — MOTIVATION → DETERMINATION (drops into P2 at 40.6 s) */}
      {!mot.hide && <Figure3D pose={mot.pose} f={f} tremble={trem(mot)} look={motLook} z={mot.z ?? 0} />}
      <Embers pose={mot.pose} t={t} k={(mot.flame ?? 0) * (mot.hide ? 0 : 1) * (mot.dim ?? 1)} seed={3} z={mot.z ?? 0} />
      {!mot.hide && <pointLight position={V(mj.sh[0], mj.sh[1] - 20, 90)} intensity={(0.7 + 1.6 * k0 + 1.2 * Math.max(0, (mot.flame ?? 0) - 1)) * (0.9 + 0.1 * noise2D("cvfl", 1, t * 8)) * (mot.dim ?? 1)} distance={360} decay={1} color={k0 > 0.5 ? "#FF9A4A" : "#E8C14A"} />}
      <Ring x={mj.sh[0]} y={mj.sh[1] + 10} at={BEAT.ignite[1] - 0.1} t={t} size={0.7} color="#FDBA74" />
      <Dust x={500} y={G(0)} at={BEAT.trip + 0.35} t={t} seed={5} scale={0.6} />
      {/* P2 — DISCIPLINE (the hero), the shadow, DETERMINATION's arrival, their exit lighting */}
      {!dis.hide && <Figure3D pose={dis.pose} f={f} look={{ ...HERO, op: dis.dim ?? 1 }} z={dis.z ?? 0} />}
      {!dis.hide && <pointLight position={V(dj.sh[0] + 20, dj.sh[1] - 40, 120)} intensity={1.5 * (dis.dim ?? 1)} distance={320} decay={1} color="#BDE9FF" />}
      {!sh2.hide && <Figure3D pose={sh2.pose} f={f} look={shadowLook(sh2.op)} />}
      {!sh2.hide && <Smoke x={chestOf(sh2.pose)[0]} y={G(1)} t={t} k={sh2.op} seed={7} />}
      <Smoke x={CRACK_X} y={G(1)} t={t} k={bumpK(t, BEAT.sh2[0] - 0.2, BEAT.glide[1])} seed={9} spread={30} />
      <Dust x={DIS_FALL_X} y={G(1)} at={BEAT.fall[1] - 0.05} t={t} seed={11} scale={0.8} />
      <Ring x={CRACK_X + 40} y={G(1) - 120} at={BEAT.flare[0]} t={t} size={1.1} color="#FB923C" dur={0.6} />
      <Ring x={CRACK_X + 40} y={G(1) - 120} at={BEAT.flare[0] + 0.12} t={t} size={0.8} color="#FDE68A" dur={0.5} />
      <Ring x={MOUTH_X + 40} y={G(1) - 100} at={BEAT.flash[0]} t={t} size={1.0} color="#FFE7B8" dur={0.6} />
      {day1 > 0.01 && <spotLight position={V(1100, G(1) - 120, 60)} angle={0.7} penumbra={0.9} intensity={3.5 * day1} distance={1200} decay={0.8} color="#FFE7B8"><object3D attach="target" position={V(500, G(1) - 60, 0)} /></spotLight>}
      {/* P3 — EGO → OBSESSION (crown, red aura, its lit exit) */}
      <Figure3D pose={obs.pose} f={f} tremble={trem(obs)} look={dark(obsRim.getStyle(), { rimW: 2.4 + 1.4 * k2 })} />
      {(() => { const oj = joints(obs.pose); return <pointLight position={V(oj.sh[0], oj.sh[1], 80)} intensity={(0.8 + 2.0 * (obs.rage ?? 0)) * (0.85 + 0.15 * Math.sin(f / 2.4))} distance={320} decay={1} color={k2 > 0.5 ? "#FF2E7E" : "#FF4824"} />; })()}
      <Crown t={t} head={headOf(obs.pose)} />
      <Ring x={headOf(obs.pose)[0]} y={headOf(obs.pose)[1] + 40} at={BEAT.egoTf - 0.15} t={t} size={0.7} color="#F472B6" />
      <Ring x={MOUTH_X + 40} y={G(2) - 100} at={BEAT.found} t={t} size={0.9} color="#FBCFE8" dur={0.6} />
      {/* the clash beside OBSESSION's lit opening: a bright / dark burst between the two, both knocked back a step (no contact injury) */}
      <Ring x={(OBS_X + UI_MEET) / 2} y={G(2) - 120} at={BEAT.clash} t={t} size={1.1} color="#F8FAFC" dur={0.55} />
      <Ring x={(OBS_X + UI_MEET) / 2} y={G(2) - 120} at={BEAT.clash + 0.06} t={t} size={0.85} color="#14060C" dur={0.6} />
      <Ring x={(OBS_X + UI_MEET) / 2} y={G(2) - 120} at={BEAT.clash + 0.12} t={t} size={0.6} color="#F472B6" dur={0.5} />
      <Dust x={(OBS_X + UI_MEET) / 2} y={G(2)} at={BEAT.clash} t={t} seed={15} scale={0.8} />
      {t > BEAT.clash - 0.05 && t < BEAT.clash + 0.5 && <pointLight position={V((OBS_X + UI_MEET) / 2, G(2) - 130, 120)} intensity={6 * (1 - win(t, BEAT.clash, BEAT.clash + 0.5))} distance={600} decay={1} color="#FFFFFF" />}
      {/* P4 — INSTINCT → ULTRA INSTINCT, its shadow; clipped to its passage so the drop into the crack leaves the frame cleanly */}
      <Clip.Provider value={t >= BEAT.climb[0] ? clip34 : clip3}>
        {!ins.hide && <Figure3D pose={ins.pose} f={f} look={dark(insRim.getStyle(), { rimW: 2.4 + 1.2 * k3, emissive: k3 > 0.5 ? "#CBD5E1" : "#000000", ei: 0.12 * k3 })} />}
        {!sh4.hide && <Figure3D pose={sh4.pose} f={f} look={shadowLook(sh4.op)} />}
        {!sh4.hide && <Smoke x={chestOf(sh4.pose)[0]} y={G(3)} t={t} k={sh4.op} seed={17} />}
      </Clip.Provider>
      {!ins.hide && (() => { const ij = joints(ins.pose); return <pointLight position={V(ij.sh[0], ij.sh[1] - 20, 90)} intensity={(0.9 + 0.9 * k3 + 4 * flash3)} distance={320} decay={1} color={k3 > 0.5 ? "#E2E8F0" : "#2DD4BF"} />; })()}
      <Ring x={joints(ins.pose).sh[0]} y={joints(ins.pose).sh[1] + 20} at={BEAT.ui - 0.1} t={t} size={0.8} color="#F8FAFC" />
      <Dust x={590} y={G(3)} at={33.2} t={t} seed={19} scale={0.5} />
      <Dust x={RUBBLE_X + 60} y={G(3)} at={BEAT.collapse[0] + 0.3} t={t} seed={21} scale={1.3} />
      <Dust x={RUBBLE_X + 140} y={G(3) - 60} at={BEAT.collapse[0] + 0.45} t={t} seed={23} scale={1.1} />
      {/* DETERMINATION's flame-light in P2 (after the drop) — the light that drives the shadow off */}
      {motInP2 && !mot.hide && <pointLight position={V(mj.sh[0] + 20, mj.sh[1], 100)} intensity={2.2 * Math.max(1, mot.flame ?? 1) * (mot.dim ?? 1)} distance={420} decay={1} color="#FF9A4A" />}
      {void COLORS2}
    </group>
  );
};
const DIS_FALL_X = 662;
const bumpK = (t: number, a: number, b: number) => Math.sin(Math.PI * win(t, a, b));

export const Cave3D: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 60, f = frame / 2;
  return (
    <AbsoluteFill style={{ backgroundColor: "#040406" }}>
      <ThreeCanvas width={CAVE3D.w} height={CAVE3D.h} shadows flat camera={{ fov: FOV, position: [540, -960, D], near: 100, far: 4000 }} gl={{ antialias: true, preserveDrawingBuffer: true, localClippingEnabled: true } as never}>
        <Cam />
        <Scene3D t={t} f={f} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
