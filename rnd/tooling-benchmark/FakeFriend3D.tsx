import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { noise2D } from "@remotion/noise";
import {
  CAM, COMP, CURB_Z, END, FRIEND, GROUND, KS, L, PHONE_MSG, PUDDLE, PUSH_C, ROAD_Y, WALL_Z, bodies, carX, cleanK, cloth, mudOn, papers,
  phoneLit, pushZoom, rainK, scoops, sidewalkMud, splashK, takeAt, umbrella, weights, type Body, type V3,
} from "../../src/templates/race/FakeFriend";
import { clamp, lerp } from "../../src/templates/race/spec";

// Fake Friend vs Real Friend, full 3D (owner Dec 14 2026 4:12 PM PKT green light; Gemini 4:32 PM Take 2 lock): the two characters
// (capsule limbs on the true 3D skeletons from FakeFriend.tsx), the night sidewalk, the curb, the road and the passing car, the wall
// with a street lamp, the puddle splash and mud, the cloth, the phone, the weights, the cones and scoops, the grade papers, the
// umbrella and the rain are Three.js geometry under ONE locked perspective camera (the matched wide of every take): eye at screen
// (490, 800), looking straight down −z with a lens shift, so the z = 0 plane maps 1:1 onto the 1080 × 1920 screen (`project` in
// FakeFriend.tsx is the same projection). The only camera move is the source's FAKE / MUD push-in (4.5 → 5.0 s, held to the cut at
// 6.0), done as a view-offset crop around PUSH_C. WebGL runs only here (SwiftShader, --gl=swangle); bake-fake-friend.sh bakes this to
// public/race/fake-friend-3d.mp4, which production plays.
export const FF3D = { w: 1080, h: 1920, frames: Math.round(END * 60) } as const;
const D = CAM.d, HW = Math.max(CAM.x, 1080 - CAM.x), HH = Math.max(CAM.y, 1920 - CAM.y), FOV = (2 * Math.atan(HH / D) * 180) / Math.PI;
const V = (x: number, y: number, z = 0): [number, number, number] => [x, -y, z];
const rnd = (seed: number) => { let s = seed * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; };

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
const mark = (letter: string, ink: string) => (c: CanvasRenderingContext2D) => {
  c.fillStyle = "#F6F3EA"; c.fillRect(0, 0, 192, 256);
  c.fillStyle = "rgba(40,50,70,0.35)"; for (let i = 0; i < 9; i++) c.fillRect(22, 150 + i * 11, 120 + (i % 3) * 16, 3);
  c.strokeStyle = ink; c.lineWidth = 9; c.beginPath(); c.arc(96, 78, 58, 0, Math.PI * 2); c.stroke();
  c.fillStyle = ink; c.font = "900 92px Inter, Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(letter, 96, 84);
};
const useTextures = () => useMemo(() => {
  const R = rnd(7);
  return {
    sky: canvasTex(64, 512, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, "#04060F"); g.addColorStop(0.55, "#0D1530"); g.addColorStop(1, "#2A2F4E");
      c.fillStyle = g; c.fillRect(0, 0, 64, 512);
    }),
    pave: canvasTex(256, 256, (c) => {
      c.fillStyle = "#5E6068"; c.fillRect(0, 0, 256, 256);
      for (let k = 0; k < 900; k++) { const v = 70 + Math.floor(R() * 40); c.fillStyle = `rgba(${v},${v},${v + 6},0.35)`; c.fillRect(R() * 256, R() * 256, 2, 2); }
      c.fillStyle = "rgba(20,20,26,0.75)"; c.fillRect(0, 0, 256, 3); c.fillRect(0, 0, 3, 256);
    }, 14, 6),
    road: canvasTex(256, 256, (c) => {
      c.fillStyle = "#24252B"; c.fillRect(0, 0, 256, 256);
      for (let k = 0; k < 1400; k++) { const v = 30 + Math.floor(R() * 30); c.fillStyle = `rgba(${v},${v},${v},0.5)`; c.fillRect(R() * 256, R() * 256, 2, 2); }
    }, 20, 4),
    brick: canvasTex(256, 128, (c) => {
      c.fillStyle = "#2A2024"; c.fillRect(0, 0, 256, 128);
      for (let r = 0; r < 8; r++) for (let k = 0; k < 5; k++) {
        const v = 70 + Math.floor(R() * 30), off = (r % 2) * 26;
        c.fillStyle = `rgb(${v + 30},${v - 10},${v - 18})`; c.fillRect(k * 52 + off - 26, r * 16 + 1, 49, 14);
      }
    }, 16, 4),
    // Codex QA Dec 14: IT'S OVER must read at phone size — two big lines in a bright message card with margins on every side
    phone: canvasTex(256, 512, (c) => {
      c.fillStyle = "#05070D"; c.fillRect(0, 0, 256, 512);
      c.fillStyle = "#F4F6FA"; c.beginPath(); c.roundRect(18, 120, 220, 250, 26); c.fill();
      c.fillStyle = "#0A0C12"; c.font = "900 76px Inter, Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
      const [w1, w2] = PHONE_MSG.split(" ");
      c.fillText(w1, 128, 200); c.fillText(w2, 128, 290);
      c.fillStyle = "#EF4444"; c.beginPath(); c.arc(128, 66, 18, 0, Math.PI * 2); c.fill();
    }),
    gradeA: canvasTex(192, 256, mark("A", "#16A34A")),
    gradeF: canvasTex(192, 256, mark("F", "#DC2626")),
    paperBack: canvasTex(192, 256, (c) => { c.fillStyle = "#E9E5DA"; c.fillRect(0, 0, 192, 256); c.fillStyle = "rgba(0,0,0,0.08)"; for (let i = 0; i < 12; i++) c.fillRect(20, 30 + i * 18, 150, 2); }),
  };
}, []);

// ── primitives ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const UP = new THREE.Vector3(0, 1, 0);
type MatP = { color: string; emissive?: string; ei?: number; basic?: boolean; side?: THREE.Side; shadow?: boolean; opacity?: number; rough?: number; metal?: number };
const Mat: React.FC<MatP> = ({ color, emissive, ei = 1, basic, side = THREE.FrontSide, opacity = 1, rough = 0.42, metal = 0.08 }) => {
  const tr = opacity < 1;
  return basic
    ? <meshBasicMaterial color={color} side={side} transparent={tr} opacity={opacity} depthWrite={!tr} />
    : <meshStandardMaterial color={color} emissive={emissive ?? "#000000"} emissiveIntensity={ei} roughness={rough} metalness={metal} side={side} transparent={tr} opacity={opacity} depthWrite={!tr} />;
};
const Seg: React.FC<{ a: V3; b: V3; r: number } & MatP> = ({ a, b, r, shadow = true, ...m }) => {
  const A = new THREE.Vector3(...V(...a)), B = new THREE.Vector3(...V(...b)), d = B.clone().sub(A), len = Math.max(0.01, d.length());
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize());
  const mid = A.clone().add(B).multiplyScalar(0.5);
  const cs = shadow && !m.basic && (m.opacity ?? 1) > 0.5;
  return (
    <group>
      <mesh position={mid} quaternion={q} castShadow={cs}><cylinderGeometry args={[r, r, len, 14, 1, true]} /><Mat {...m} /></mesh>
      <mesh position={B} castShadow={cs}><sphereGeometry args={[r, 14, 10]} /><Mat {...m} /></mesh>
      <mesh position={A} castShadow={cs}><sphereGeometry args={[r, 14, 10]} /><Mat {...m} /></mesh>
    </group>
  );
};
const Ball: React.FC<{ p: V3; r: number } & MatP> = ({ p, r, shadow = true, ...m }) => (
  <mesh position={V(...p)} castShadow={shadow && !m.basic && (m.opacity ?? 1) > 0.5}><sphereGeometry args={[r, 22, 16]} /><Mat {...m} /></mesh>
);

// ── the characters ──────────────────────────────────────────────────────────────────────────────────────────────────────
type Look = { body: string; head: string; rim: string; rimW: number; emissive?: string; ei?: number };
const LIMB = 10 * KS, TORSO_R = 13 * KS, HEAD = L.head;
const MUD = "#5A3B1E";
// mud splats on a body: spots on the face, torso and legs (amount 0 → 1); `clean` clears the cheek patch the cloth wiped
const SPOTS = (() => { const R = rnd(77); return Array.from({ length: 22 }, () => ({ part: Math.floor(R() * 4), u: R(), a: R() * Math.PI * 2, s: 0.55 + 0.6 * R() })); })();
const Mud: React.FC<{ b: Body; k: number; clean?: number; back?: boolean }> = ({ b, k, clean = 0, back }) => {
  if (k < 0.02) return null;
  const n = Math.round(SPOTS.length * k);
  return (
    <group>
      {SPOTS.slice(0, n).map((s, i) => {
        let base: V3, r: number;
        if (s.part === 0) { base = b.head; r = HEAD; } else if (s.part === 1) { base = [lerp(b.hip[0], b.neck[0], s.u), lerp(b.hip[1], b.neck[1], s.u), lerp(b.hip[2], b.neck[2], s.u)]; r = TORSO_R; }
        else if (s.part === 2) { base = [lerp(b.knL[0], b.ftL[0], s.u), lerp(b.knL[1], b.ftL[1], s.u), lerp(b.knL[2], b.ftL[2], s.u)]; r = LIMB; }
        else { base = [lerp(b.elR[0], b.haR[0], s.u), lerp(b.elR[1], b.haR[1], s.u), lerp(b.elR[2], b.haR[2], s.u)]; r = LIMB; }
        const face = back ? -1 : 1;
        const p: V3 = [base[0] + Math.cos(s.a) * r * 0.55, base[1] + Math.sin(s.a) * r * 0.5, base[2] + face * r * 0.88];
        const cheekSpot = s.part === 0 && Math.cos(s.a) < 0;
        const op = cheekSpot ? 1 - clean : 1;
        if (op < 0.03) return null;
        return <mesh key={i} position={V(...p)} scale={[1, 0.8, 0.45]}><sphereGeometry args={[r * 0.42 * s.s, 10, 8]} /><meshStandardMaterial color={MUD} roughness={0.9} transparent={op < 1} opacity={op} /></mesh>;
      })}
    </group>
  );
};
const Figure: React.FC<{ b: Body; look: Look; mud: number }> = ({ b, look, mud }) => {
  const nk: V3 = [(b.shL[0] + b.shR[0]) / 2, (b.shL[1] + b.shR[1]) / 2 - 2, (b.shL[2] + b.shR[2]) / 2];
  const col = new THREE.Color(look.body).lerp(new THREE.Color("#4A3524"), mud * 0.35).getStyle();
  const body: MatP = { color: col, emissive: look.emissive, ei: look.ei, rough: lerp(0.45, 0.2, b.wet) };
  const rim: MatP = { color: look.rim, basic: true, side: THREE.BackSide, shadow: false };
  const segs = (r: number, p: MatP) => (
    <>
      <Seg a={b.hip} b={nk} r={r + (TORSO_R - LIMB)} {...p} />
      <Seg a={b.shL} b={b.shR} r={r} {...p} />
      <Seg a={b.hiL} b={b.hiR} r={r} {...p} />
      <Seg a={b.hiL} b={b.knL} r={r} {...p} /><Seg a={b.knL} b={b.ftL} r={r} {...p} />
      <Seg a={b.hiR} b={b.knR} r={r} {...p} /><Seg a={b.knR} b={b.ftR} r={r} {...p} />
      <Seg a={b.shL} b={b.elL} r={r} {...p} /><Seg a={b.elL} b={b.haL} r={r} {...p} />
      <Seg a={b.shR} b={b.elR} r={r} {...p} /><Seg a={b.elR} b={b.haR} r={r} {...p} />
    </>
  );
  return (
    <group>
      {segs(LIMB + look.rimW, rim)}
      <Ball p={b.head} r={HEAD + look.rimW} {...rim} />
      {segs(LIMB, body)}
      <Ball p={b.head} r={HEAD} {...body} color={look.head} />
      <Ball p={b.haL} r={LIMB * 1.3} {...body} />
      <Ball p={b.haR} r={LIMB * 1.3} {...body} />
    </group>
  );
};

// ── the set: a night sidewalk, the curb, the road, a brick wall with a street lamp ─────────────────────────────────────────────
const Street: React.FC<{ t: number; rain: number; mud: number }> = ({ t, rain, mud }) => {
  const tx = useTextures();
  const wet = Math.max(rain, 0.15);
  const lamp = 0.92 + 0.08 * noise2D("fflamp", 1, t * 3);
  return (
    <group>
      <mesh position={V(490, -900, -2600)}><planeGeometry args={[9000, 6000]} /><meshBasicMaterial map={tx.sky} /></mesh>
      {/* the wall behind them (brick, with a darker cap) */}
      <mesh position={V(490, GROUND - 520, WALL_Z)} receiveShadow><planeGeometry args={[4200, 1040]} /><meshStandardMaterial map={tx.brick} roughness={0.9} /></mesh>
      <mesh position={V(490, GROUND - 1040, WALL_Z + 10)}><boxGeometry args={[4200, 30, 24]} /><meshStandardMaterial color="#1A1416" /></mesh>
      {/* the sidewalk (z from the wall to the curb), its curb edge and the road in front */}
      <mesh position={V(490, GROUND + 20, (WALL_Z + CURB_Z) / 2)} receiveShadow><boxGeometry args={[4200, 40, CURB_Z - WALL_Z]} /><meshStandardMaterial map={tx.pave} color="#C8CAD2" roughness={lerp(0.85, 0.3, wet)} metalness={0.05} /></mesh>
      <mesh position={V(490, GROUND + 8, CURB_Z)} receiveShadow><boxGeometry args={[4200, 46, 18]} /><meshStandardMaterial color="#9A9CA4" roughness={0.7} /></mesh>
      <mesh position={V(490, ROAD_Y + 20, CURB_Z + 700)} receiveShadow><boxGeometry args={[4200, 40, 1400]} /><meshStandardMaterial map={tx.road} roughness={lerp(0.8, 0.25, wet)} metalness={0.1} /></mesh>
      {/* the puddle in the gutter and, after the splash, mud on the sidewalk around the friend */}
      <mesh position={V(PUDDLE[0], PUDDLE[1] - 0.5, PUDDLE[2])} rotation={[-Math.PI / 2, 0, 0]} scale={[1.6, 0.7, 1]}><circleGeometry args={[110, 36]} /><meshStandardMaterial color="#3B2C1E" roughness={0.12} metalness={0.3} /></mesh>
      {mud > 0.02 && [[620, 90, 70], [720, 120, 50], [560, 40, 44], [300, 60, 80]].map(([x, z, r], i) => (
        <mesh key={i} position={V(x, GROUND - 0.6, z)} rotation={[-Math.PI / 2, 0, 0]} scale={[1.4, 0.8, 1]}><circleGeometry args={[r * mud, 24]} /><meshStandardMaterial color={MUD} roughness={0.5} transparent opacity={0.9} /></mesh>
      ))}
      {/* the street lamp (left, behind) and its warm pool of light */}
      <mesh position={V(-60, GROUND - 560, WALL_Z + 60)} castShadow><cylinderGeometry args={[8, 11, 1120, 12]} /><meshStandardMaterial color="#20242C" metalness={0.6} roughness={0.4} /></mesh>
      <mesh position={V(20, GROUND - 1110, WALL_Z + 60)}><boxGeometry args={[170, 14, 14]} /><meshStandardMaterial color="#20242C" /></mesh>
      <mesh position={V(100, GROUND - 1092, WALL_Z + 60)}><sphereGeometry args={[18, 16, 12]} /><meshBasicMaterial color="#FFE2A8" /></mesh>
      <mesh position={V(100, GROUND - 1092, WALL_Z + 58)}><circleGeometry args={[90 * lamp, 28]} /><meshBasicMaterial color="#FFC978" transparent opacity={0.18} depthWrite={false} /></mesh>
      <pointLight position={V(100, GROUND - 1080, WALL_Z + 120)} intensity={2.4 * lamp} distance={2200} decay={0.7} color="#FFC98A" />
    </group>
  );
};
// the car: a low sedan driving left → right along the near lane (only its lit side passes under the actors' feet)
const Car: React.FC<{ x: number }> = ({ x }) => {
  const z = CURB_Z + 230, y = ROAD_Y;
  return (
    <group>
      <mesh position={V(x, y - 52, z)} castShadow><boxGeometry args={[460, 66, 190]} /><meshStandardMaterial color="#25425E" metalness={0.6} roughness={0.25} /></mesh>
      <mesh position={V(x - 20, y - 108, z)} castShadow><boxGeometry args={[260, 50, 170]} /><meshStandardMaterial color="#1B2C40" metalness={0.5} roughness={0.2} /></mesh>
      {[-150, 150].map((dx) => <mesh key={dx} position={V(x + dx, y - 24, z + 92)} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[30, 30, 22, 20]} /><meshStandardMaterial color="#111" /></mesh>)}
      <mesh position={V(x + 232, y - 58, z + 60)}><boxGeometry args={[8, 16, 36]} /><meshBasicMaterial color="#FFF6D8" /></mesh>
      <mesh position={V(x + 232, y - 58, z - 60)}><boxGeometry args={[8, 16, 36]} /><meshBasicMaterial color="#FFF6D8" /></mesh>
      <spotLight position={V(x + 240, y - 58, z)} angle={0.45} penumbra={0.6} intensity={3} distance={1400} decay={0.6} color="#FFF2CC"><object3D attach="target" position={V(x + 900, ROAD_Y, z)} /></spotLight>
    </group>
  );
};
// the splash: a sheet of muddy droplets from the puddle up onto the friend (0 → 1 over 0.7 s)
const DROPS = (() => { const R = rnd(33); return Array.from({ length: 46 }, () => ({ dx: -90 + R() * 180, h: 0.55 + 0.55 * R(), s: 4 + 5 * R(), z: R() })); })();
const Splash: React.FC<{ k: number; f: Body }> = ({ k, f }) => {
  if (k <= 0 || k >= 1) return null;
  const tgt = f.hip;
  return (
    <group>
      {DROPS.map((d, i) => {
        const u = k, x = lerp(PUDDLE[0] + d.dx * 0.4, tgt[0] + d.dx, u), z = lerp(PUDDLE[2], tgt[2] + 20 + d.z * 40, u);
        const y = lerp(PUDDLE[1], tgt[1] - 60, u) - Math.sin(u * Math.PI) * 260 * d.h;
        return <mesh key={i} position={V(x, y, z)}><sphereGeometry args={[d.s, 7, 6]} /><meshStandardMaterial color={i % 3 ? "#6B4A28" : "#8FA0B0"} roughness={0.3} transparent opacity={1 - u * 0.6} /></mesh>;
      })}
    </group>
  );
};
const Cloth: React.FC<{ p: V3 }> = ({ p }) => <mesh position={V(...p)} rotation={[0.3, 0.2, 0.4]} castShadow><boxGeometry args={[46, 34, 7]} /><meshStandardMaterial color="#E9EEF4" roughness={0.95} /></mesh>;
const Phone: React.FC<{ b: Body; lit: number }> = ({ b, lit }) => {
  const tx = useTextures();
  const p: V3 = [b.haR[0] - 4, b.haR[1] - 48, b.haR[2] + 12];
  return (
    <group position={V(...p)} rotation={[0.04, -0.06, 0.02]}>
      <mesh castShadow><boxGeometry args={[60, 116, 7]} /><meshStandardMaterial color="#0A0C12" metalness={0.5} roughness={0.3} /></mesh>
      <mesh position={[0, 0, 3.8]}><planeGeometry args={[54, 108]} /><meshBasicMaterial map={tx.phone} color={new THREE.Color("#222").lerp(new THREE.Color("#FFFFFF"), lit)} toneMapped={false} /></mesh>
      {lit > 0.05 && <pointLight position={[0, 0, 30]} intensity={0.8 * lit} distance={200} decay={1} color="#AFC6FF" />}
    </group>
  );
};
const Dumbbell: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={V(...p)}>
    <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[5, 5, 52, 10]} /><meshStandardMaterial color="#9AA4B2" metalness={0.85} roughness={0.3} /></mesh>
    {[-22, 22].map((dx) => <mesh key={dx} position={[dx, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[19, 19, 12, 8]} /><meshStandardMaterial color="#1C1F26" roughness={0.6} /></mesh>)}
  </group>
);
const SCOOP = ["#F7C8D8", "#F3E2B0"];
const Cone: React.FC<{ p: V3; tip: number }> = ({ p, tip }) => (
  <mesh position={V(p[0], p[1] + 20, p[2])} rotation={[Math.PI, 0, tip * 1.2]} castShadow><coneGeometry args={[16, 50, 14]} /><meshStandardMaterial color="#C8913E" roughness={0.8} /></mesh>
);
const Scoop: React.FC<{ p: V3; i: number; landed?: boolean }> = ({ p, i, landed }) => (
  <mesh position={V(p[0], p[1] + (landed ? 4 : 0), p[2])} scale={landed ? [1.4, 0.5, 1.3] : [1, 1, 1]} castShadow><sphereGeometry args={[19, 18, 14]} /><meshStandardMaterial color={SCOOP[i]} roughness={0.6} /></mesh>
);
const Paper: React.FC<{ p: V3; flip: number; mark: string }> = ({ p, flip, mark: m }) => {
  const tx = useTextures();
  return (
    <group position={V(...p)} rotation={[0, Math.PI * (1 - flip), 0]}>
      <mesh position={[0, 0, 0.6]}><planeGeometry args={[96, 128]} /><meshStandardMaterial map={m === "A" ? tx.gradeA : tx.gradeF} roughness={0.9} /></mesh>
      <mesh position={[0, 0, -0.6]} rotation={[0, Math.PI, 0]}><planeGeometry args={[96, 128]} /><meshStandardMaterial map={tx.paperBack} roughness={0.9} /></mesh>
    </group>
  );
};
const Umbrella: React.FC<{ u: NonNullable<ReturnType<typeof umbrella>> }> = ({ u }) => {
  const shaft = 150 * KS, open = u.open;
  return (
    <group position={V(...u.grip)} rotation={[0, 0, -u.tilt]}>
      <mesh position={[0, shaft / 2, 0]} castShadow><cylinderGeometry args={[2.6, 2.6, shaft, 8]} /><meshStandardMaterial color="#2B2B30" metalness={0.6} /></mesh>
      <mesh position={[0, shaft - 10 + 20 * (1 - open), 0]} scale={[lerp(0.18, 1, open), lerp(1.8, 0.55, open), lerp(0.18, 1, open)]} castShadow={u.flying < 0.05}>
        <sphereGeometry args={[150 * KS, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#1F2A44" roughness={0.5} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, -8, 0]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[8, 2.4, 6, 12, Math.PI]} /><meshStandardMaterial color="#2B2B30" /></mesh>
    </group>
  );
};
const Rain: React.FC<{ t: number; k: number; shelter: V3 | null }> = ({ t, k, shelter }) => {
  const drops = useMemo(() => { const R = rnd(21); return Array.from({ length: 320 }, () => ({ x: -200 + R() * 1400, z: -360 + R() * 900, ph: R(), sp: 1900 + R() * 700 })); }, []);
  if (k < 0.01) return null;
  return (
    <group>
      {drops.map((d, i) => {
        const y = -100 + ((d.ph * 1500 + t * d.sp) % 1500), x = d.x - 0.12 * (y + 100);
        // the canopy keeps the rain off whoever is under it (drops stop at the canopy)
        if (shelter && Math.abs(x - shelter[0]) < 130 * KS && y > shelter[1] && Math.abs(d.z - shelter[2]) < 160) return null;
        return <mesh key={i} position={V(x, y, d.z)} rotation={[0, 0, -0.12]}><cylinderGeometry args={[1.3, 1.3, 46, 4, 1, true]} /><meshBasicMaterial color="#B9D4F5" transparent opacity={0.55 * k} depthWrite={false} /></mesh>;
      })}
    </group>
  );
};

const Cam: React.FC<{ t: number }> = ({ t }) => {
  const { camera, gl } = useThree();
  const c = camera as THREE.PerspectiveCamera;
  c.fov = FOV; c.aspect = HW / HH; c.near = 100; c.far = 8000;
  c.position.set(CAM.x, -CAM.y, D); c.lookAt(CAM.x, -CAM.y, 0);
  const z = pushZoom(t);
  // the push-in: a smaller view window around PUSH_C, so PUSH_C stays put on screen while everything grows ×z
  c.setViewOffset(2 * HW, 2 * HH, HW - CAM.x + PUSH_C.x * (1 - 1 / z), HH - CAM.y + PUSH_C.y * (1 - 1 / z), 1080 / z, 1920 / z);
  c.updateProjectionMatrix(); c.updateMatrixWorld();
  gl.shadowMap.type = THREE.PCFSoftShadowMap;
  return null;
};
// the companion's rim follows the take's label (crimson FAKE, green REAL); the friend keeps one calm look in every take
const COMP_LOOK = (real: boolean): Look => ({ body: "#2A2B33", head: "#F2EEE6", rim: real ? "#22C55E" : "#EF4444", rimW: 3.0 });
const FRIEND_LOOK: Look = { body: "#E8E8EC", head: "#FFFFFF", emissive: "#8FA6C0", ei: 0.18, rim: "#38BDF8", rimW: 2.6 };

const Scene3D: React.FC<{ t: number }> = ({ t }) => {
  const T = takeAt(t), b = bodies(t), [c, f] = b;
  const rain = rainK(t), car = carX(t), sk = splashK(t), um = umbrella(t, c), w = weights(t, b), sc = scoops(t, b), pp = papers(t, b), cl = cloth(t, c);
  const shelter: V3 | null = um && um.flying < 0.05 && um.open > 0.5 ? [um.grip[0] + 20, um.grip[1] - 150 * KS, um.grip[2]] : null;
  return (
    <group>
      <ambientLight intensity={0.42} color="#AFC0E0" />
      <hemisphereLight args={["#8FA6D0", "#2A2420", 0.5]} />
      <directionalLight position={[490 + 250, 2600, 900]} intensity={1.7} color="#E4ECFF" castShadow
        shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-900} shadow-camera-right={900} shadow-camera-top={1000} shadow-camera-bottom={-1000}
        shadow-camera-near={200} shadow-camera-far={5000} shadow-bias={-0.0004} shadow-normalBias={0.6}>
        <object3D attach="target" position={[490, -1100, 0]} />
      </directionalLight>
      <spotLight position={V(480, 200, 700)} angle={0.42} penumbra={0.85} intensity={1.6} distance={2800} decay={0.5} color="#E8F2FF">
        <object3D attach="target" position={V(480, 1000, 0)} />
      </spotLight>
      <Street t={t} rain={rain} mud={sidewalkMud(t)} />
      {car !== null && <Car x={car} />}
      <Splash k={sk} f={f} />
      <Figure b={c} look={COMP_LOOK(T.real)} mud={mudOn(COMP, t)} />
      <Figure b={f} look={FRIEND_LOOK} mud={mudOn(FRIEND, t)} />
      <Mud b={f} k={mudOn(FRIEND, t)} clean={cleanK(t)} />
      <Mud b={c} k={mudOn(COMP, t)} back />
      <Mud b={c} k={mudOn(COMP, t) * 0.6} />
      {cl && <Cloth p={cl} />}
      {T.kind === "break" && <Phone b={f} lit={phoneLit(t)} />}
      {w && w.map((p, i) => <Dumbbell key={i} p={p} />)}
      {sc && (
        <group>
          <Cone p={sc.cones[0]} tip={sc.tipK} />
          <Cone p={sc.cones[1]} tip={0} />
          {sc.scoop.map((s, i) => <Scoop key={i} p={s.p} i={i} landed={"landed" in s && !!s.landed} />)}
        </group>
      )}
      {pp && pp.map((p, i) => <Paper key={i} p={p.p} flip={p.flip} mark={p.mark} />)}
      {um && <Umbrella u={um} />}
      <Rain t={t} k={rain} shelter={shelter} />
    </group>
  );
};

export const FakeFriend3D: React.FC = () => {
  const frame = useCurrentFrame();
  const t = clamp(frame / 60, 0, END - 1e-3);
  return (
    <AbsoluteFill style={{ backgroundColor: "#04060F" }}>
      <ThreeCanvas width={FF3D.w} height={FF3D.h} shadows flat camera={{ fov: FOV, position: [CAM.x, -CAM.y, D], near: 100, far: 8000 }} gl={{ antialias: true, preserveDrawingBuffer: true }}>
        <Cam t={t} />
        <Scene3D t={t} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
