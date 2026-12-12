import React, { createContext, useContext, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { noise2D } from "@remotion/noise";
import { joints, type Pose } from "../../src/templates/viral/rig";
import {
  BEAT, CEIL, COLORS, CONTACT, END, FLOOR, G, GC, GR, HATCH_W, HX, PANEL_H, PANEL_TOP, PLATE, SPIKE, VIEW,
  closeOf, discipline, faceL, faceR, grind, lidAngle1, lidAngle2, liftHand, madTfK, madness, motColour, motivation, obsTfK,
  obsession, type Fig,
} from "../../src/templates/race/CrushingRoom";
import { clamp, lerp, smooth } from "../../src/templates/race/spec";

// Crushing Room, full 3D (owner Dec 12 11:57 AM PKT [OWNER VISUAL DIRECTION → CLAUDE CODE | FULL 3D CAST & WORLD]; Codex
// [READY FOR CLAUDE CODE — FIX | PR #73]): every fighter, chamber, hazard wall, spike, hatch, the corridor, torches, debris
// and dust are real Three.js geometry under ONE locked perspective camera (the fixed 1× wide; no zoom, no cuts). The
// choreography is the reviewed animatic's (src/templates/race/CrushingRoom.tsx: the same pose functions, beats and walls), so
// the flat name pills / HUD that production draws on top line up exactly: the camera is placed so the z = 0 plane (where the
// fighters move) maps 1:1 onto the 1080×1920 screen. WebGL runs only here (SwiftShader, --gl=swangle); bake-crushing-room.sh
// bakes this to public/race/crushing-room-3d.mp4, which the production scene plays frame-for-frame.
export const CR3D = { w: 1080, h: 1920, frames: Math.round(END * 60) } as const;
const D = 1450, FOV = (2 * Math.atan(960 / D) * 180) / Math.PI;
const ZB = -130, ZF = 80; // back wall / front edge of every slab
const win = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const rgb = (c: string) => new THREE.Color(`rgb(${c})`);
type V3 = [number, number, number];
const V = (x: number, y: number, z = 0): V3 => [x, -y, z]; // screen (x, y) → world

// clipping: DISCIPLINE's chamber (its own view slides down one room) is cut to its fixed panel band
const Clip = createContext<THREE.Plane[] | undefined>(undefined);
const useClip = () => useContext(Clip);
// each bounding plane passes through the camera, so the band is exact on screen at every depth (not just at z = 0)
const band = (y0: number, y1: number) => {
  const C = new THREE.Vector3(540, -960, D);
  const plane = (y: number, inside: number) => {
    const p = new THREE.Plane().setFromCoplanarPoints(C, new THREE.Vector3(0, -y, 0), new THREE.Vector3(1080, -y, 0));
    if (p.distanceToPoint(new THREE.Vector3(540, -inside, 0)) < 0) p.negate();
    return p;
  };
  return [plane(y0, (y0 + y1) / 2), plane(y1, (y0 + y1) / 2)];
};

const Box: React.FC<{ x0: number; x1: number; y0: number; y1: number; z0?: number; z1?: number; color?: string; map?: THREE.Texture; emissive?: string; ei?: number; rough?: number; metal?: number; cast?: boolean; opacity?: number; basic?: boolean; rot?: number }> = ({ x0, x1, y0, y1, z0 = ZB, z1 = ZF, color = "#ffffff", map, emissive, ei = 1, rough = 0.85, metal = 0, cast = true, opacity = 1, basic = false, rot = 0 }) => {
  const clip = useClip();
  if (x1 - x0 < 0.01 || y1 - y0 < 0.01) return null;
  const tr = opacity < 1;
  return (
    <mesh position={V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)} rotation={[0, 0, rot]} castShadow={cast && !basic && opacity >= 1 && !clip} receiveShadow={!basic}>
      <boxGeometry args={[x1 - x0, y1 - y0, z1 - z0]} />
      {basic
        ? <meshBasicMaterial color={color} transparent={tr} opacity={opacity} clippingPlanes={clip} depthWrite={!tr} />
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
const useTextures = () => useMemo(() => ({
  hazard: canvasTex(128, 128, (c) => {
    c.fillStyle = "#151515"; c.fillRect(0, 0, 128, 128);
    c.fillStyle = "#E2B007";
    for (let i = -2; i < 4; i++) { c.beginPath(); c.moveTo(i * 64, 128); c.lineTo(i * 64 + 32, 128); c.lineTo(i * 64 + 160, 0); c.lineTo(i * 64 + 128, 0); c.closePath(); c.fill(); }
  }, 1, 4),
  brick: canvasTex(256, 176, (c) => {
    c.fillStyle = "#808080"; c.fillRect(0, 0, 256, 176);
    for (let r = 0; r < 4; r++) for (let k = -1; k < 3; k++) {
      const x = (r % 2 ? -62 : 0) + k * 124, y = r * 44, v = 150 + ((r * 7 + k * 13) % 5) * 9;
      c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(x + 3, y + 3, 118, 38);
    }
  }, 1080 / 248, 1),
}), []);

// ── the room ───────────────────────────────────────────────────────────────────────────────────────────────────────────
const TONES = ["#1A2A1F", "#2C1A1D", "#1A2436", "#2C2716"];
const Torch: React.FC<{ x: number; y: number; t: number; seed: number }> = ({ x, y, t, seed }) => {
  const fl = 0.78 + 0.22 * noise2D("crtorch", seed, t * 7);
  const clip = useClip();
  return (
    <group>
      <Box x0={x - 5} x1={x + 5} y0={y} y1={y + 28} z0={ZB} z1={ZB + 16} color="#3A2A1C" cast />
      <mesh position={V(x, y - 12 * fl, ZB + 10)}>
        <coneGeometry args={[8, 30 * fl, 12]} />
        <meshBasicMaterial color="#FBBF24" clippingPlanes={clip} />
      </mesh>
      <mesh position={V(x, y - 6, ZB + 14)}>
        <sphereGeometry args={[5, 10, 8]} />
        <meshBasicMaterial color="#FEF3C7" clippingPlanes={clip} />
      </mesh>
      <mesh position={V(x, y - 8, ZB + 4)}>
        <circleGeometry args={[70 * fl, 24]} />
        <meshBasicMaterial color="#F59E0B" transparent opacity={0.1} depthWrite={false} clippingPlanes={clip} />
      </mesh>
    </group>
  );
};
// a hazard wall: a striped block, a steel face, the flat push plate and rows of 3D steel spikes (not on the plate band)
const Wall: React.FC<{ k: number; side: -1 | 1; face: number; top: number; floor: number; t: number; hole?: number }> = ({ k, side, face, top, floor, t, hole = 0 }) => {
  const tx = useTextures();
  const clip = useClip();
  const gx = grind(k, t);
  const ys: number[] = [];
  for (let y = top + CEIL + 14; y < floor - 8; y += 30) if (y < floor + PLATE[0] - 6 || y > floor + PLATE[1] + 6) ys.push(y);
  const f = face + gx, inner = side < 0 ? f - 14 : f + 14;
  const yTop = top + CEIL, yBot = hole > 0 ? floor - 236 : floor;
  return (
    <group>
      {hole > 0 && <>
        {/* the smashed opening: a tunnel through the wall's thickness, daylight at its far end; the wall's front lip and
            back stay, so OBSESSION runs into the hole and out of sight */}
        <Box x0={-80} x1={inner} y0={yBot} y1={floor} z0={ZB} z1={-60} color="#ffffff" map={tx.hazard} rough={0.7} />
        <Box x0={-80} x1={f - 120} y0={yBot} y1={floor} z0={48} z1={ZF - 6} color="#ffffff" map={tx.hazard} rough={0.7} cast />
        <Box x0={-80} x1={f - 14} y0={yBot + 8} y1={floor} z0={-59} z1={-57} color="#FFF4D6" basic opacity={hole} />
        {[[f - 120, yBot - 6, 18], [f - 96, yBot + 10, 14], [f - 112, floor - 24, 16], [f - 40, yBot - 4, 16]].map(([x, y, sz], i) => <Box key={i} x0={x - sz / 2} x1={x + sz / 2} y0={y - sz / 2} y1={y + sz / 2} z0={46} z1={ZF - 4} color="#E2B007" rough={0.8} rot={0.4 * i + 0.3} />)}
      </>}
      <Box x0={side < 0 ? -80 : inner} x1={side < 0 ? inner : 1160} y0={yTop} y1={yBot} z0={ZB} z1={ZF - 6} color="#ffffff" map={tx.hazard} rough={0.7} cast />
      <Box x0={side < 0 ? f - 14 : f} x1={side < 0 ? f : f + 14} y0={yTop} y1={yBot} z0={ZB} z1={ZF - 4} color="#6B717C" rough={0.35} metal={0.6} cast />
      {hole === 0 && <Box x0={side < 0 ? f - 2 : f - 6} x1={side < 0 ? f + 6 : f + 2} y0={floor + PLATE[0]} y1={floor + PLATE[1]} z0={-40} z1={40} color="#A4ABB6" rough={0.3} metal={0.7} cast />}
      {ys.filter((y) => y < yBot - 6).map((y) => [-95, -50, -5, 40].map((z) => (
        <mesh key={`${y}${z}`} position={V(f - side * SPIKE / 2, y, z)} rotation={[0, 0, side < 0 ? -Math.PI / 2 : Math.PI / 2]} castShadow={!clip}>
          <coneGeometry args={[9, SPIKE, 10]} />
          <meshStandardMaterial color="#D3D8E0" roughness={0.25} metalness={0.85} clippingPlanes={clip} />
        </mesh>
      )))}
    </group>
  );
};
// the chamber shell: back wall (stone blocks), ceiling slab, floor slab — with optional hatch openings in either
const Shell: React.FC<{ k: number; top: number; t: number; tone: string; floorHole?: boolean; ceilHole?: number; hatchGlow?: number }> = ({ k, top, t, tone, floorHole, ceilHole = -1 }) => {
  const tx = useTextures();
  const g = top + FLOOR, h0 = HX - HATCH_W / 2, h1 = HX + HATCH_W / 2;
  return (
    <group>
      <Box x0={-80} x1={1160} y0={top} y1={top + PANEL_H} z0={ZB - 10} z1={ZB} color={tone} map={tx.brick} rough={0.95} />
      <Torch x={300} y={top + 70} t={t} seed={k * 2} />
      <Torch x={680} y={top + 70} t={t} seed={k * 2 + 1} />
      {/* ceiling */}
      {ceilHole < 0 ? <Box x0={-80} x1={1160} y0={top} y1={top + CEIL} color="#2A2D35" /> : <>
        <Box x0={-80} x1={h0} y0={top} y1={top + CEIL} color="#2A2D35" />
        <Box x0={h1} x1={1160} y0={top} y1={top + CEIL} color="#2A2D35" />
        <Box x0={h0} x1={h1} y0={top} y1={top + CEIL} z0={ZB} z1={-45} color="#2A2D35" />
        {/* the hatch's own trapdoor, sliding open into the slab (light pours in behind it) */}
        <Box x0={h0} x1={lerp(h1, h0 + 2, ceilHole)} y0={top + CEIL - 7} y1={top + CEIL - 1} z0={-45} z1={35} color="#6B5A45" rough={0.8} />
        {ceilHole > 0.02 && <Box x0={h0} x1={h1} y0={top - 2} y1={top + CEIL - 7} z0={-45} z1={35} color="#FFF2C8" basic opacity={Math.min(1, ceilHole * 1.4)} />}
      </>}
      {/* floor */}
      {!floorHole ? <Box x0={-80} x1={1160} y0={g} y1={top + PANEL_H} color="#59606E" /> : <>
        <Box x0={-80} x1={h0} y0={g} y1={top + PANEL_H} color="#59606E" />
        <Box x0={h1} x1={1160} y0={g} y1={top + PANEL_H} color="#59606E" />
        <Box x0={h0} x1={h1} y0={g} y1={top + PANEL_H} z0={ZB} z1={-45} color="#59606E" />
      </>}
      <Box x0={-80} x1={1160} y0={g} y1={g + 3} z0={ZF - 4} z1={ZF + 1} color="#5B6270" rough={0.4} metal={0.4} />
    </group>
  );
};
// a floor-hatch lid hinged on its left edge (z axis), opening up and over to the left; `glow` = a cyan seam
const Lid: React.FC<{ g: number; angle: number; glow?: number }> = ({ g, angle, glow = 0 }) => {
  const clip = useClip();
  const x0 = HX - HATCH_W / 2, a = (angle * Math.PI) / 180;
  return (
    <group position={V(x0, g, -5)} rotation={[0, 0, a]}>
      <mesh position={[HATCH_W / 2, -3, 0]} castShadow={!clip} receiveShadow>
        <boxGeometry args={[HATCH_W, 7, 78]} />
        <meshStandardMaterial color="#8A6F4E" roughness={0.8} clippingPlanes={clip} />
      </mesh>
      {[-26, 0, 26].map((z) => (
        <mesh key={z} position={[HATCH_W / 2, 1, z]}><boxGeometry args={[HATCH_W, 2, 4]} /><meshStandardMaterial color="#5C4630" clippingPlanes={clip} /></mesh>
      ))}
      {angle < 60 && <mesh position={[HATCH_W * 0.86, 3, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[6, 1.6, 8, 16]} /><meshStandardMaterial color="#D6C3A2" metalness={0.7} roughness={0.3} clippingPlanes={clip} /></mesh>}
      {glow > 0.01 && <mesh position={[HATCH_W / 2, -1, 0]}><boxGeometry args={[HATCH_W + 8, 3, 84]} /><meshBasicMaterial color="#38BDF8" transparent opacity={glow} depthWrite={false} clippingPlanes={clip} /></mesh>}
    </group>
  );
};

// ── the fighters: a shared 3D stickman rig (capsule limbs, sphere joints and head) driven by the animatic's poses ──────
const UP = new THREE.Vector3(0, 1, 0);
type Look = { body: string; rim: string; rimW: number; emissive?: string; ei?: number; head?: string; strain?: number; band?: boolean; dim?: number };
const Seg: React.FC<{ a: V3; b: V3; r: number; color: string; emissive?: string; ei?: number; basic?: boolean; side?: THREE.Side; opacity?: number; shadow?: boolean }> = ({ a, b, r, color, emissive, ei = 1, basic, side = THREE.FrontSide, opacity = 1, shadow = true }) => {
  const clip = useClip();
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = Math.max(0.01, d.length());
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize());
  const mid = A.clone().add(B).multiplyScalar(0.5);
  const mat = basic
    ? <meshBasicMaterial color={color} side={side} transparent={opacity < 1} opacity={opacity} clippingPlanes={clip} />
    : <meshStandardMaterial color={color} emissive={emissive ?? "#000000"} emissiveIntensity={ei} roughness={0.38} metalness={0.1} transparent={opacity < 1} opacity={opacity} clippingPlanes={clip} />;
  return (
    <group>
      <mesh position={mid} quaternion={q} castShadow={shadow && !basic}><cylinderGeometry args={[r, r, len, 14, 1, true]} />{mat}</mesh>
      <mesh position={B} castShadow={shadow && !basic}><sphereGeometry args={[r, 14, 10]} />{mat}</mesh>
      <mesh position={A} castShadow={shadow && !basic}><sphereGeometry args={[r, 14, 10]} />{mat}</mesh>
    </group>
  );
};
const LIMB = 5.6, TORSO = 7.4, HEAD = 14;
const Fighter3D: React.FC<{ pose: Pose; look: Look; f: number; tremble?: number }> = ({ pose, look, f, tremble = 0 }) => {
  const clip = useClip();
  const jit = (a: number, b: number) => (tremble > 0.05 ? Math.sin(f * a + b) * tremble : 0);
  const sh = (v: [number, number] | undefined, k: number): [number, number] | undefined => (v ? [v[0] + jit(2.9, k), v[1] + jit(3.7, k + 1)] : v);
  const j = joints(tremble > 0.05 ? { ...pose, armF: sh(pose.armF, 1), armB: sh(pose.armB, 2), legF: sh(pose.legF, 3), legB: sh(pose.legB, 4) } : pose);
  const zf = 7, zb = -7;
  const p = (q: number[], z: number) => V(q[0], q[1], z);
  const parts = (r: (x: number) => number, props: Omit<React.ComponentProps<typeof Seg>, "a" | "b" | "r">, armProps = props) => (
    <>
      <Seg a={p(j.sh, zb)} b={p(j.aB.e, zb)} r={r(LIMB)} {...armProps} /><Seg a={p(j.aB.e, zb)} b={p(j.aB.h, zb)} r={r(LIMB)} {...armProps} />
      <Seg a={p(j.hip, zb)} b={p(j.lB.k, zb)} r={r(LIMB)} {...props} /><Seg a={p(j.lB.k, zb)} b={p(j.lB.ft, zb)} r={r(LIMB)} {...props} />
      <Seg a={p(j.hip, 0)} b={p(j.sh, 0)} r={r(TORSO)} {...props} />
      <Seg a={p(j.hip, zf)} b={p(j.lF.k, zf)} r={r(LIMB)} {...props} /><Seg a={p(j.lF.k, zf)} b={p(j.lF.ft, zf)} r={r(LIMB)} {...props} />
      <Seg a={p(j.sh, zf)} b={p(j.aF.e, zf)} r={r(LIMB)} {...armProps} /><Seg a={p(j.aF.e, zf)} b={p(j.aF.h, zf)} r={r(LIMB)} {...armProps} />
    </>
  );
  const dim = look.dim ?? 1, op = dim < 0.999 ? dim : 1;
  const strainK = look.strain ?? 0;
  const armBody = strainK > 0.05 ? { color: "#7a1a1a", emissive: "#EF4444", ei: strainK * (0.65 + 0.35 * Math.sin(f / 2.2)) } : null;
  const headPos = p(j.head, 0);
  return (
    <group>
      {/* the rim: a slightly larger back-faced shell in the fighter's colour */}
      {parts((x) => x + look.rimW, { color: look.rim, basic: true, side: THREE.BackSide, opacity: op, shadow: false })}
      <mesh position={headPos}><sphereGeometry args={[HEAD + look.rimW, 20, 14]} /><meshBasicMaterial color={look.rim} side={THREE.BackSide} transparent={op < 1} opacity={op} clippingPlanes={clip} /></mesh>
      {parts((x) => x, { color: look.body, emissive: look.emissive, ei: look.ei, opacity: op }, armBody ? { ...armBody, opacity: op } : { color: look.body, emissive: look.emissive, ei: look.ei, opacity: op })}
      <mesh position={headPos} castShadow><sphereGeometry args={[HEAD, 20, 14]} /><meshStandardMaterial color={look.head ?? look.body} emissive={look.emissive ?? "#000000"} emissiveIntensity={look.ei ?? 1} roughness={0.4} transparent={op < 1} opacity={op} clippingPlanes={clip} /></mesh>
      {look.band && (() => {
        const tilt = Math.atan2(j.head[0] - j.sh[0], j.sh[1] - j.head[1]);
        return <mesh position={[headPos[0], headPos[1] + 3, 0]} rotation={[Math.PI / 2, 0, -tilt]}><torusGeometry args={[HEAD + 0.8, 2.6, 8, 28]} /><meshBasicMaterial color="#38BDF8" clippingPlanes={clip} /></mesh>;
      })()}
    </group>
  );
};

// ── effects (all in-world) ─────────────────────────────────────────────────────────────────────────────────────────────
const rnd = (seed: number) => { let s = seed * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; };
const Dust: React.FC<{ x: number; y: number; at: number; t: number; seed: number; scale?: number }> = ({ x, y, at, t, seed, scale = 0.7 }) => {
  const clip = useClip();
  const u = (t - at) / 0.55;
  if (u < 0 || u > 1) return null;
  const R = rnd(seed);
  return <group>{Array.from({ length: 7 }, (_, i) => {
    const a = R() * Math.PI, sp = (30 + R() * 60) * scale, r0 = (10 + R() * 10) * scale;
    return <mesh key={i} position={V(x + Math.cos(a) * sp * u * (R() < 0.5 ? -1 : 1), y - 6 - Math.sin(a) * sp * 0.5 * u, -20 + R() * 60)}><sphereGeometry args={[r0 * (0.6 + 1.6 * u), 10, 8]} /><meshStandardMaterial color="#8a8d94" transparent opacity={0.5 * (1 - u)} depthWrite={false} clippingPlanes={clip} /></mesh>;
  })}</group>;
};
const Burst: React.FC<{ x: number; y: number; at: number; t: number; size?: number; color?: string; seed?: number }> = ({ x, y, at, t, size = 0.6, color = "#FFFFFF", seed = 1 }) => {
  const clip = useClip();
  const u = (t - at) / 0.4;
  if (u < 0 || u > 1) return null;
  const R = rnd(seed);
  return (
    <group>
      <mesh position={V(x, y, 20)}><torusGeometry args={[(20 + 110 * u) * size, (5 - 3.5 * u) * size, 8, 36]} /><meshBasicMaterial color={color} transparent opacity={1 - u} depthWrite={false} clippingPlanes={clip} /></mesh>
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2 + R(), d = (30 + 120 * u) * size;
        return <mesh key={i} position={V(x + Math.cos(a) * d, y + Math.sin(a) * d + 60 * u * u, 10 + R() * 30)}><sphereGeometry args={[3.2 * size + 1, 6, 6]} /><meshBasicMaterial color={i % 2 ? "#FFD27A" : "#FFFFFF"} transparent opacity={1 - u} clippingPlanes={clip} /></mesh>;
      })}
    </group>
  );
};
const Shards: React.FC<{ x: number; y: number; at: number; t: number; dir: number; color: string; n?: number; seed?: number; floor: number }> = ({ x, y, at, t, dir, color, n = 8, seed = 3, floor }) => {
  const clip = useClip();
  const u = t - at;
  if (u < 0 || u > 1.6) return null;
  const R = rnd(seed);
  return <group>{Array.from({ length: n }, (_, i) => {
    const vx = dir * (60 + R() * 160), vy = -(80 + R() * 160), sz = 6 + R() * 10;
    const px = x + vx * Math.min(u, 0.9), py = Math.min(floor - sz / 2, y + vy * u + 520 * u * u);
    return <mesh key={i} position={V(px, py, -20 + R() * 70)} rotation={[R() * 6 + u * 9, R() * 6, R() * 6 + u * 7]} castShadow><boxGeometry args={[sz, sz * 0.7, sz * 0.8]} /><meshStandardMaterial color={color} roughness={0.5} metalness={0.4} clippingPlanes={clip} /></mesh>;
  })}</group>;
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
const unmute = (c: string) => { const a = c.split(",").map(Number), b = [150, 156, 170]; return a.map((v, i) => Math.round(clamp((v - b[i] * 0.38) / 0.62, 0, 255))).join(", "); };
const HERO: Look = { body: "#F4F4F6", head: "#FFFFFF", emissive: "#9FB2C8", ei: 0.12, rim: "#38BDF8", rimW: 3.2, band: true };
const dark = (rim: string, extra: Partial<Look> = {}): Look => ({ body: new THREE.Color("#262A33").lerp(new THREE.Color(rim), 0.18).getStyle(), rim, rimW: 2.2, ...extra });

const Scene3D: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const mad = madness(t), obs = obsession(t), dis = discipline(t), mot = motivation(t);
  const view = VIEW(t);
  const clip3 = useMemo(() => band(PANEL_TOP[2], PANEL_TOP[2] + PANEL_H), []);
  const clip0 = useMemo(() => band(PANEL_TOP[0] + 2, PANEL_TOP[0] + PANEL_H), []);
  const rescue = t >= BEAT.prone[0];
  const lit2 = smooth(win(t, BEAT.open2[0] + 0.15, BEAT.open2[1]));
  const trem = (fig: Fig, calm = false) => (calm ? 0 : 5 * Math.max(fig.strain ?? 0, (fig.rage ?? 0) ** 2 * 0.8, 1.4 * (fig.fury ?? 0)));
  // looks: the hero bright and calm; the others dark with harsh coloured rims
  const madRim = new THREE.Color(`rgb(${unmute(COLORS[0])})`).lerp(new THREE.Color("#EAFFEA"), 0.55 * madTfK(t) * (0.75 + 0.25 * Math.sin(t * 14)));
  const obsRim = rgb(COLORS[1]).lerp(new THREE.Color("#FFE4E4"), 0.5 * obsTfK(t) * (0.75 + 0.25 * Math.sin(t * 14)));
  const mc = motColour(t), restored = win(t, BEAT.colour[0], BEAT.colour[1]);
  const motLook: Look = restored > 0
    ? { body: new THREE.Color("#3A3214").lerp(new THREE.Color("#E9C21A"), 0.75 * restored).getStyle(), rim: "#FACC15", rimW: 3, emissive: "#FACC15", ei: 0.25 * restored, strain: mot.strain }
    : dark(`rgb(${unmute(mc.c)})`, { rimW: 2.6 - 0.8 * mc.k, dim: 1 - 0.3 * mc.k, strain: mot.strain });
  const tank = (k: number, kids?: React.ReactNode, opts: { floorHole?: boolean; ceilHole?: number; hole?: number; lamp?: number } = {}) => {
    const top = PANEL_TOP[k], g = G(k);
    return (
      <group>
        <Shell k={k} top={top} t={t} tone={TONES[k]} floorHole={opts.floorHole} ceilHole={opts.ceilHole} />
        <Wall k={k} side={-1} face={faceL(k, t)} top={top} floor={g} t={t} hole={opts.hole} />
        <Wall k={k} side={1} face={faceR(k, t)} top={top} floor={g} t={t} />
        <pointLight position={V(490, top + 90, 40)} intensity={2.2 * (opts.lamp ?? 1) * (0.9 + 0.1 * noise2D("crlamp", k, t * 5))} distance={900} decay={0.6} color="#FFC98A" />
        {kids}
      </group>
    );
  };
  const hole = smooth(win(t, BEAT.burst, BEAT.burst + 0.12));
  const jumpOpen = smooth(win(t, BEAT.jump + 0.08, BEAT.jump + 0.25));
  const open4 = smooth(win(t, BEAT.open2[0] + 0.1, BEAT.open2[1]));
  const hx0 = HX - HATCH_W / 2, hx1 = HX + HATCH_W / 2;
  return (
    <group>
      <ambientLight intensity={0.28} color="#B8C2D6" />
      <hemisphereLight args={["#AFC3E0", "#2A2218", 0.35]} />
      <directionalLight position={[540 - 30, -960 + 1400, 300]} intensity={0.9} color="#DDE6F5" />
      <directionalLight position={[540 - 380, -960 + 520, 1500]} intensity={2.1} color="#FFF1DE" castShadow
        shadow-mapSize-width={2048} shadow-mapSize-height={4096} shadow-camera-left={-640} shadow-camera-right={640} shadow-camera-top={1100} shadow-camera-bottom={-1100}
        shadow-camera-near={200} shadow-camera-far={3400} shadow-bias={-0.0004} shadow-normalBias={0.6}>
        <object3D attach="target" position={[540, -960, 0]} />
      </directionalLight>
      {/* the void around the stack + the dividers between chambers (fixed) */}
      <Box x0={-400} x1={1480} y0={-400} y1={2320} z0={ZB - 60} z1={ZB - 40} color="#050608" basic />
      {[PANEL_TOP[0] - 16, ...PANEL_TOP.map((y) => y + PANEL_H)].map((y, i) => (
        <group key={i}>
          {i === 3 ? <>
            <Box x0={-80} x1={hx0} y0={y} y1={y + 16} z0={ZB} z1={ZF + 6} color="#0B0C10" />
            <Box x0={hx1} x1={1160} y0={y} y1={y + 16} z0={ZB} z1={ZF + 6} color="#0B0C10" />
            <Box x0={hx0} x1={hx1} y0={y} y1={y + 16} z0={ZB} z1={-45} color="#0B0C10" />
            {lit2 > 0 && <Box x0={hx0} x1={hx1} y0={y - 2} y1={y + 18} z0={-45} z1={-40} color="#FFF2C8" basic opacity={0.3 + 0.6 * lit2} />}
          </> : <Box x0={-80} x1={1160} y0={y} y1={y + 16} z0={ZB} z1={ZF + 6} color="#0B0C10" />}
          <Box x0={-80} x1={1160} y0={y + 6} y1={y + 10} z0={ZF + 6} z1={ZF + 8} color={i === 2 || i === 3 ? "#38BDF8" : "#3A3F4A"} basic opacity={i === 2 || i === 3 ? 0.7 : 1} />
        </group>
      ))}
      {/* chamber 1 — MADNESS (its ceiling hatch is punched open on the jump) */}
      {tank(0, <>
        <Clip.Provider value={clip0}>
          {!mad.hide && <Fighter3D pose={mad.pose} f={f} tremble={trem(mad)} look={dark(madRim.getStyle(), { rimW: 2.6 + 1.6 * madTfK(t) })} />}
        </Clip.Provider>
        {madTfK(t) > 0.02 && !mad.hide && <pointLight position={V(joints(mad.pose).sh[0], joints(mad.pose).sh[1], 60)} intensity={1.6 * madTfK(t)} distance={260} decay={1} color="#4ADE80" />}
        <Burst x={faceR(0, BEAT.kick) - SPIKE} y={G(0) - 120} at={BEAT.kick} t={t} size={0.7} seed={4} />
        <Shards x={faceR(0, BEAT.kick) - SPIKE} y={G(0) - 120} at={BEAT.kick} t={t} dir={-1} color="#C9CED6" floor={G(0)} seed={7} />
        <Dust x={HX} y={G(0)} at={BEAT.slam1} t={t} seed={21} scale={0.9} />
        <Dust x={faceR(0, 2.2) - 40} y={G(0)} at={2.35} t={t} seed={31} scale={0.5} />
      </>, { ceilHole: jumpOpen })}
      {/* chamber 2 — OBSESSION (cracks, then smashes a hole through the left wall) */}
      {tank(1, <>
        {!obs.hide && <Fighter3D pose={obs.pose} f={f} tremble={trem(obs)} look={dark(obsRim.getStyle(), { rimW: 2.8 + 1.4 * obsTfK(t), strain: obs.strain, dim: obs.dim })} />}
        {!obs.hide && (obs.rage ?? 0) > 0.05 && <pointLight position={V(joints(obs.pose).sh[0], joints(obs.pose).sh[1], 70)} intensity={(0.6 + 2.2 * (obs.rage ?? 0)) * (0.85 + 0.15 * Math.sin(f / 2.4))} distance={300} decay={1} color="#FF4824" />}
        {t > BEAT.hit1 && t < BEAT.burst + 0.05 && [[-26, -34, -16, -40], [-34, 12, -30, -6], [-18, 40, -26, 30]].map((c, i) => {
          const x = faceL(1, BEAT.hit1) + grind(1, t), y = G(1) - 140, k = smooth(win(t, BEAT.hit1, BEAT.hit1 + 0.2));
          return <group key={i}>
            <Seg a={V(x + 1, y, ZF - 5)} b={V(x + 1 + c[0] * k, y + c[1] * k, ZF - 5)} r={2.2} color="#050505" basic shadow={false} />
            <Seg a={V(x + 1 + c[0] * k, y + c[1] * k, ZF - 5)} b={V(x + 1 + (c[0] + c[2]) * k, y + (c[1] + c[3]) * k, ZF - 5)} r={1.8} color="#050505" basic shadow={false} />
          </group>;
        })}
        {hole > 0 && <pointLight position={V(40, G(1) - 120, 30)} intensity={3 * hole} distance={500} decay={1} color="#FFE9B8" />}
        <Burst x={faceL(1, BEAT.hit1) + 4} y={G(1) - 140} at={BEAT.hit1} t={t} size={0.55} seed={5} />
        <Burst x={faceL(1, BEAT.burst) + 4} y={G(1) - 120} at={BEAT.burst} t={t} size={0.9} seed={6} />
        <Shards x={faceL(1, BEAT.burst)} y={G(1) - 150} at={BEAT.burst} t={t} dir={1} color="#E2B007" n={10} floor={G(1)} seed={9} />
        <Shards x={faceL(1, BEAT.burst)} y={G(1) - 120} at={BEAT.burst + 0.02} t={t} dir={-1} color="#2A2A2A" n={6} floor={G(1)} seed={12} />
        <Dust x={faceL(1, BEAT.burst) + 30} y={G(1)} at={BEAT.burst} t={t} seed={9} scale={0.9} />
        <Dust x={faceL(1, 3.35) + 50} y={G(1)} at={3.6} t={t} seed={33} scale={0.5} />
      </>, { hole })}
      {/* chamber 3 — DISCIPLINE: its own view slides down one room to the corridor; the dividers never move */}
      <Clip.Provider value={clip3}>
        <group position={[0, view, 0]}>
          {tank(2, <>
            <Lid g={GR} angle={lidAngle1(t)} glow={smooth(win(t, BEAT.seam, BEAT.seam + 0.3)) * (1 - win(t, BEAT.grip, BEAT.grip + 0.3)) * (0.7 + 0.3 * Math.sin(t * 6))} />
            <Dust x={faceR(2, 4.5) - 40} y={GR} at={4.75} t={t} seed={35} scale={0.45} />
          </>, { floorHole: true, lamp: 1 - view / PANEL_H })}
          {/* the escape corridor under the crushing room: torch-lit stone, a warm light at the mouth (x 860+) */}
          <Corridor t={t} open={lit2} />
          <Lid g={GC} angle={lidAngle2(t)} />
          {!rescue && <Fighter3D pose={dis.pose} f={f} look={HERO} />}
          <Dust x={HX} y={GC} at={BEAT.drop[1]} t={t} seed={5} scale={0.6} />
        </group>
      </Clip.Provider>
      {/* chamber 4 — MOTIVATION */}
      {tank(3, <>
        {lit2 > 0 && <mesh position={V(HX, (PANEL_TOP[3] + CEIL + G(3)) / 2, -50)}><cylinderGeometry args={[36, 90, G(3) - PANEL_TOP[3] - CEIL, 4, 1, true]} /><meshBasicMaterial color="#FFF2C8" transparent opacity={0.1 * lit2} depthWrite={false} side={THREE.DoubleSide} /></mesh>}
        {lit2 > 0 && <pointLight position={V(HX, PANEL_TOP[3] + 40, 0)} intensity={2.4 * lit2} distance={420} decay={1} color="#FFF2C8" />}
        {(t < 29.6) && <Fighter3D pose={mot.pose} f={f} tremble={trem(mot)} look={motLook} />}
        <Dust x={HX} y={G(3)} at={BEAT.slam4} t={t} seed={14} scale={1} />
        <Dust x={faceL(3, BEAT.lurch) + 40} y={G(3)} at={BEAT.lurch} t={t} seed={3} />
        <Dust x={faceL(3, 5.62) + 50} y={G(3)} at={5.85} t={t} seed={37} scale={0.5} />
      </>, { ceilHole: open4 })}
      {/* the rescue: both figures in the corridor + shaft + bottom chamber (screen space; the corridor has slid into place) */}
      {rescue && (
        <group>
          {t >= 29.6 && <Fighter3D pose={mot.pose} f={f} tremble={trem(mot)} look={motLook} />}
          <group position={[0, PANEL_H, 0]}><Fighter3D pose={dis.pose} f={f} look={HERO} /></group>
          {t >= BEAT.clasp && t < 31.5 && <mesh position={V(liftHand(t)[0], liftHand(t)[1], 12)}><torusGeometry args={[16 + 8 * Math.sin(t * 10), 2.4, 8, 32]} /><meshBasicMaterial color="#7DD3FC" transparent opacity={1 - win(t, 31.2, 31.5)} depthWrite={false} /></mesh>}
          <Burst x={CONTACT[0]} y={CONTACT[1]} at={BEAT.clasp} t={t} size={0.35} color="#BAE6FD" seed={8} />
        </group>
      )}
      {/* the hero's key light: a soft cyan fill that follows DISCIPLINE */}
      {(() => { const hj = joints(dis.pose); const yy = rescue ? hj.sh[1] : hj.sh[1] - view; return <pointLight position={V(hj.sh[0] + 30, yy - 40, 120)} intensity={1.4} distance={300} decay={1} color="#BDE9FF" />; })()}
    </group>
  );
};
const Corridor: React.FC<{ t: number; open: number }> = ({ t }) => {
  const tx = useTextures();
  const top = PANEL_TOP[2] + PANEL_H, g = GC, hx0 = HX - HATCH_W / 2, hx1 = HX + HATCH_W / 2;
  return (
    <group>
      <Box x0={-80} x1={1160} y0={top} y1={top + PANEL_H} z0={ZB - 10} z1={ZB} color="#24304A" map={tx.brick} rough={0.95} />
      <Torch x={250} y={top + 80} t={t} seed={11} />
      {/* the lit exit: a stone doorway at the corridor's end, daylight behind it, its glow spilling along the floor */}
      <Box x0={840} x1={1160} y0={top + CEIL + 40} y1={g} z0={ZB - 4} z1={ZB + 2} color="#FFF7E0" basic />
      <Box x0={812} x1={840} y0={top + CEIL + 26} y1={g} z0={ZB} z1={ZB + 40} color="#4A4F5C" />
      <Box x0={812} x1={1160} y0={top + CEIL + 26} y1={top + CEIL + 40} z0={ZB} z1={ZB + 40} color="#4A4F5C" />
      {[0.5, 0.32, 0.18].map((o, i) => <Box key={i} x0={840 - 70 * (i + 1)} x1={840} y0={top + CEIL + 40 - 10 * i} y1={g} z0={ZB + 1 + i} z1={ZB + 2 + i} color="#FFE8B0" basic opacity={o * 0.35} />)}
      <pointLight position={V(900, top + 160, 40)} intensity={3.2 * clamp(VIEW(t) / PANEL_H)} distance={700} decay={1} color="#FFE9C0" />
      <Box x0={-80} x1={hx0} y0={g} y1={top + PANEL_H} color="#59606E" />
      <Box x0={hx1} x1={1160} y0={g} y1={top + PANEL_H} color="#59606E" />
      <Box x0={hx0} x1={hx1} y0={g} y1={top + PANEL_H} z0={ZB} z1={-45} color="#59606E" />
      <Box x0={-80} x1={1160} y0={g} y1={g + 3} z0={ZF - 4} z1={ZF + 1} color="#5B6270" rough={0.4} metal={0.4} />
    </group>
  );
};

export const CrushingRoom3D: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 60, f = frame / 2; // f = the animatic's 30 Hz tick
  return (
    <AbsoluteFill style={{ backgroundColor: "#050608" }}>
      <ThreeCanvas width={CR3D.w} height={CR3D.h} shadows flat camera={{ fov: FOV, position: [540, -960, D], near: 100, far: 4000 }} gl={{ antialias: true, preserveDrawingBuffer: true }}>
        <Cam />
        <Scene3D t={t} f={f} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
export { closeOf };
