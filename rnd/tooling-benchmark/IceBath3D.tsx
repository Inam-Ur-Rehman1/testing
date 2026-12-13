import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { noise2D } from "@remotion/noise";
import {
  CAM, DAYS, END, GROUND, HERO, KIND, KS, L, LANES, TUB, bodyAt, flashK, freezeAt, frostOf, inWater, rainK, snowK, tremOf, type Body, type V3,
} from "../../src/templates/race/IceBath";
import { clamp, lerp } from "../../src/templates/race/spec";

// Ice Bath, full 3D (owner Dec 12–13: every character and the whole set in 3D; Gemini Dec 13 10:50 AM PKT clearance; Codex Dec 13
// 11:34 AM PKT measured brief): the four characters (capsule limbs on true 3D skeletons from IceBath.tsx), four identical ice tubs
// (wood staves, steel bands, water, eight floating ice cubes, a towel on the same hook behind each), the night deck, the fence with
// string lights, the pines, the sky, rain, lightning, snow, frost, breath and splashes are Three.js geometry under ONE locked
// perspective camera (the fixed 1× wide): eye at screen (490, 400), looking straight down −z with a lens shift, so the z = 0 plane
// maps 1:1 onto the 1080×1920 screen and the flat clock cards / pills / HUD drawn by production line up exactly (`project` in
// IceBath.tsx is the same projection). WebGL runs only here (SwiftShader, --gl=swangle); bake-ice-bath.sh bakes this to
// public/race/ice-bath-3d.mp4, which production plays.
export const IB3D = { w: 1080, h: 1920, frames: Math.round(END * 60) } as const;
const D = CAM.d, HW = Math.max(CAM.x, 1080 - CAM.x), HH = Math.max(CAM.y, 1920 - CAM.y), FOV = (2 * Math.atan(HH / D) * 180) / Math.PI;
const V = (x: number, y: number, z = 0): [number, number, number] => [x, -y, z];
const win = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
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
const useTextures = () => useMemo(() => {
  const R = rnd(7);
  return {
    sky: canvasTex(64, 512, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, "#050817"); g.addColorStop(0.5, "#0E1838"); g.addColorStop(0.85, "#24305A"); g.addColorStop(1, "#3A3F66");
      c.fillStyle = g; c.fillRect(0, 0, 64, 512);
    }),
    stars: canvasTex(512, 512, (c) => {
      c.clearRect(0, 0, 512, 512);
      for (let i = 0; i < 240; i++) { const a = 0.4 + 0.6 * R(); c.fillStyle = `rgba(255,255,255,${a})`; c.fillRect(R() * 512, R() * 512, 1.6, 1.6); }
    }, 3, 1),
    deck: canvasTex(256, 256, (c) => {
      for (let i = 0; i < 8; i++) {
        const v = 70 + Math.floor(R() * 26);
        c.fillStyle = `rgb(${v + 22},${v + 8},${v - 6})`; c.fillRect(0, i * 32, 256, 32);
        c.fillStyle = "rgba(0,0,0,0.55)"; c.fillRect(0, i * 32 + 30, 256, 2);
        for (let k = 0; k < 40; k++) { c.fillStyle = `rgba(0,0,0,${0.05 + 0.08 * R()})`; c.fillRect(R() * 256, i * 32 + R() * 30, 20 + R() * 40, 1); }
      }
    }, 6, 10),
    stave: canvasTex(256, 64, (c) => {
      c.fillStyle = "#6B4A2E"; c.fillRect(0, 0, 256, 64);
      for (let i = 0; i < 16; i++) { const v = 90 + Math.floor(R() * 30); c.fillStyle = `rgb(${v + 20},${v - 10},${v - 40})`; c.fillRect(i * 16, 0, 15, 64); c.fillStyle = "rgba(0,0,0,0.6)"; c.fillRect(i * 16 + 15, 0, 1, 64); }
    }, 1, 1),
    fence: canvasTex(128, 64, (c) => {
      for (let i = 0; i < 8; i++) { const v = 44 + Math.floor(R() * 14); c.fillStyle = `rgb(${v + 12},${v + 4},${v - 4})`; c.fillRect(i * 16, 0, 14, 64); c.fillStyle = "rgba(0,0,0,0.7)"; c.fillRect(i * 16 + 14, 0, 2, 64); }
    }, 24, 1),
    water: canvasTex(128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 4, 64, 64, 64);
      g.addColorStop(0, "#8FD8F0"); g.addColorStop(0.7, "#3E9CC0"); g.addColorStop(1, "#1E5E7E");
      c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    }),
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
type Look = { body: string; emissive?: string; ei?: number; rim: string; rimW: number; band?: boolean; crown?: boolean; armGlow?: number; head?: string };
const LIMB = 10 * KS, TORSO_R = 13 * KS, HEAD = L.head;
const jitter = (p: V3, k: number, f: number, s: number): V3 => (k > 0.02 ? [p[0] + Math.sin(f * 2.9 + s) * k * 4, p[1] + Math.sin(f * 3.7 + s * 1.7) * k * 3, p[2]] : p);
const Figure: React.FC<{ b: Body; look: Look; f: number }> = ({ b, look, f }) => {
  if (b.vis < 0.02) return null;
  const tr = b.trem, op = b.vis;
  const sL = jitter(b.shL, tr * 0.6, f, 1), sR = jitter(b.shR, tr * 0.6, f, 2), eL = jitter(b.elL, tr, f, 3), eR = jitter(b.elR, tr, f, 4);
  const hL = jitter(b.haL, tr * 0.5, f, 8), hR = jitter(b.haR, tr * 0.5, f, 9);
  const kL = jitter(b.knL, tr * 0.4, f, 5), kR = jitter(b.knR, tr * 0.4, f, 6), hd = jitter(b.head, tr * 0.5, f, 7);
  const nk: V3 = [(sL[0] + sR[0]) / 2, (sL[1] + sR[1]) / 2 - 2, (sL[2] + sR[2]) / 2];
  const glow = look.armGlow ?? 0;
  const body: MatP = { color: look.body, emissive: look.emissive, ei: look.ei, opacity: op, rough: lerp(0.45, 0.18, b.wet) };
  const arm: MatP = glow > 0.03 ? { color: "#4A1012", emissive: "#EF4444", ei: glow, opacity: op } : body;
  const rim: MatP = { color: look.rim, basic: true, side: THREE.BackSide, shadow: false, opacity: op };
  const segs = (r: number, p: MatP, ap = p) => (
    <>
      <Seg a={b.hip} b={nk} r={r + (TORSO_R - LIMB)} {...p} />
      <Seg a={sL} b={sR} r={r} {...p} />
      <Seg a={b.hiL} b={b.hiR} r={r} {...p} />
      <Seg a={b.hiL} b={kL} r={r} {...p} /><Seg a={kL} b={b.ftL} r={r} {...p} />
      <Seg a={b.hiR} b={kR} r={r} {...p} /><Seg a={kR} b={b.ftR} r={r} {...p} />
      <Seg a={sL} b={eL} r={r} {...ap} /><Seg a={eL} b={hL} r={r} {...ap} />
      <Seg a={sR} b={eR} r={r} {...ap} /><Seg a={eR} b={hR} r={r} {...ap} />
    </>
  );
  const tilt = Math.atan2(hd[0] - nk[0], nk[1] - hd[1]);
  return (
    <group>
      {segs(LIMB + look.rimW, rim)}
      <Ball p={hd} r={HEAD + look.rimW} {...rim} />
      {segs(LIMB, body, arm)}
      <Ball p={hd} r={HEAD} {...body} color={look.head ?? look.body} />
      <Ball p={hL} r={LIMB * 1.3} {...arm} />
      <Ball p={hR} r={LIMB * 1.3} {...arm} />
      {look.band && <mesh position={V(hd[0], hd[1] - 8, hd[2])} rotation={[Math.PI / 2, 0, -tilt]}><torusGeometry args={[HEAD + 1, 4, 10, 32]} /><meshBasicMaterial color="#38BDF8" transparent={op < 1} opacity={op} /></mesh>}
      {look.crown && (
        <group position={V(hd[0], hd[1] - HEAD * 0.95, hd[2])} rotation={[0, 0, -tilt]}>
          <mesh position={[0, 4, 0]}><cylinderGeometry args={[HEAD * 0.62, HEAD * 0.7, 10, 18, 1, true]} /><meshStandardMaterial color="#FACC15" emissive="#A86A00" emissiveIntensity={0.5} metalness={0.8} roughness={0.25} side={THREE.DoubleSide} transparent={op < 1} opacity={op} /></mesh>
          {[0, 1, 2, 3, 4].map((k) => { const a = (k / 5) * Math.PI * 2; return <mesh key={k} position={[Math.cos(a) * HEAD * 0.62, 15, Math.sin(a) * HEAD * 0.62]}><coneGeometry args={[4.2, 12, 6]} /><meshStandardMaterial color="#FACC15" emissive="#A86A00" emissiveIntensity={0.5} metalness={0.8} roughness={0.25} transparent={op < 1} opacity={op} /></mesh>; })}
        </group>
      )}
      {b.towel > 0.02 && (() => { // DISCIPLINE's towel round its shoulders, the ends in its hands
        const tw: MatP = { color: "#5FA8D8", emissive: "#1E5A86", ei: 0.25, opacity: op * clamp(b.towel * 2), rough: 0.95 };
        const back = (p: V3): V3 => [p[0], p[1] + 6, p[2] - 4];
        // an end follows its hand while the hand holds it near the chest; a hand that reaches away lets that end hang from the shoulder
        const end = (h: V3, s: V3): V3 => { const k = clamp((Math.hypot(h[0] - s[0], h[1] - s[1], h[2] - s[2]) - L.upper * 0.95) / (L.upper * 0.35)); return [lerp(h[0], s[0] + 2, k), lerp(h[1], s[1] + L.upper * 0.8, k), lerp(h[2], s[2] + 8, k)]; };
        return (<group><Seg a={back(sL)} b={back(sR)} r={LIMB * 1.7} {...tw} /><Seg a={back(sL)} b={end(hL, sL)} r={LIMB * 1.45} {...tw} /><Seg a={back(sR)} b={end(hR, sR)} r={LIMB * 1.45} {...tw} /></group>);
      })()}
    </group>
  );
};

// ── the set ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
const TUB_MID = (TUB.rim + GROUND) / 2, TUB_H = GROUND - TUB.rim;
const ICE = (() => { const R = rnd(41); return Array.from({ length: 8 }, () => ({ a: R() * Math.PI * 2, r: 0.45 + 0.4 * R(), s: 11 + R() * 6, ry: R() * 3, ph: R() * 6 })); })();
const Tub: React.FC<{ i: number; t: number; snow: number; rain: number; shake: number; splash: number }> = ({ i, t, snow, rain, shake, splash }) => {
  const tx = useTextures(), lx = LANES[i];
  const ripple = 0.4 + shake;
  return (
    <group>
      {/* staves (outside), the inner wall, the floor, two steel bands and the rim */}
      <mesh position={V(lx, TUB_MID, 0)} castShadow receiveShadow><cylinderGeometry args={[TUB.r + 6, TUB.r + 10, TUB_H, 40, 1, true]} /><meshStandardMaterial map={tx.stave} color="#C9A27A" roughness={0.75} side={THREE.FrontSide} /></mesh>
      <mesh position={V(lx, TUB_MID, 0)}><cylinderGeometry args={[TUB.r, TUB.r + 4, TUB_H, 40, 1, true]} /><meshStandardMaterial color="#3E5F70" roughness={0.6} side={THREE.BackSide} /></mesh>
      <mesh position={V(lx, TUB.floor, 0)} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[TUB.r, 32]} /><meshStandardMaterial color="#2D4A5A" /></mesh>
      {[TUB.rim + 40, (TUB.rim + GROUND) / 2 + 10, GROUND - 30].map((y) => <mesh key={y} position={V(lx, y, 0)} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[TUB.r + 7 + (y - TUB.rim) / TUB_H * 4, 3.2, 8, 48]} /><meshStandardMaterial color="#9AA4B2" metalness={0.85} roughness={0.3} /></mesh>)}
      <mesh position={V(lx, TUB.rim, 0)} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[TUB.r + 3, 5, 10, 48]} /><meshStandardMaterial color="#8A6440" roughness={0.6} /></mesh>
      {snow > 0.02 && <mesh position={V(lx, TUB.rim - 5, 0)} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[TUB.r + 3, 5 + 3 * snow, 8, 48]} /><meshStandardMaterial color="#F4F8FF" roughness={0.9} transparent opacity={snow} /></mesh>}
      {/* the water: a slightly translucent sheet (what is under it reads as submerged), ripples, eight ice cubes */}
      <mesh position={V(lx, TUB.water, 0)} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[TUB.r - 1, 40]} /><meshStandardMaterial map={tx.water} color="#BFEFFF" roughness={0.08} metalness={0.2} transparent opacity={0.84} emissive="#0E3A52" emissiveIntensity={0.35} /></mesh>
      {[0, 1, 2].map((k) => {
        const ph = ((t * (0.55 + 0.4 * ripple) + k / 3) % 1);
        return <mesh key={k} position={V(lx, TUB.water - 0.6, 0)} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[ph * TUB.r * 0.9, ph * TUB.r * 0.9 + 2.2, 40]} /><meshBasicMaterial color="#E8FBFF" transparent opacity={(1 - ph) * 0.35 * Math.min(1, ripple)} depthWrite={false} /></mesh>;
      })}
      {ICE.map((c, k) => {
        const bob = Math.sin(t * (1.4 + 0.3 * k) + c.ph) * (2 + 4 * shake), a = c.a + 0.08 * Math.sin(t * 0.4 + k);
        return <mesh key={k} position={V(lx + Math.cos(a) * TUB.r * c.r, TUB.water - c.s * 0.3 + bob * 0.4, Math.sin(a) * TUB.r * c.r * 0.9)} rotation={[0.2 * Math.sin(t + k), c.ry, 0.15]}>
          <boxGeometry args={[c.s, c.s * 0.8, c.s]} /><meshStandardMaterial color="#E6F7FF" roughness={0.05} metalness={0.1} transparent opacity={0.88} emissive="#9ADCF5" emissiveIntensity={0.25} /></mesh>;
      })}
      {rain > 0.05 && [0, 1, 2, 3, 4].map((k) => { const ph = (t * 1.7 + k * 0.37 + i * 0.13) % 1, a = k * 2.1 + i; return <mesh key={`r${k}`} position={V(lx + Math.cos(a) * TUB.r * 0.6, TUB.water - 0.8, Math.sin(a) * TUB.r * 0.5)} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[ph * 16, ph * 16 + 1.6, 20]} /><meshBasicMaterial color="#FFFFFF" transparent opacity={(1 - ph) * 0.5 * rain} depthWrite={false} /></mesh>; })}
      {splash > 0.01 && Array.from({ length: 16 }, (_, k) => { // droplets thrown up by a scramble out
        const a = (k / 16) * Math.PI * 2, sp = 70 + (k % 4) * 22, u = 1 - splash;
        return <mesh key={`s${k}`} position={V(lx + Math.cos(a) * (30 + sp * u), TUB.water - 140 * u + 220 * u * u, Math.sin(a) * (20 + sp * 0.6 * u))}><sphereGeometry args={[3.4, 6, 5]} /><meshBasicMaterial color="#DDF6FF" transparent opacity={splash * 0.9} depthWrite={false} /></mesh>;
      })}
    </group>
  );
};
// the identical towel hook behind every tub (DISCIPLINE is the one who uses its towel)
const Hook: React.FC<{ i: number; towel: boolean; snow: number }> = ({ i, towel, snow }) => {
  const x = LANES[i] + TUB.r * 0.72, z = -TUB.r - 60, top = GROUND - 250;
  return (
    <group>
      <mesh position={V(x, (top + GROUND) / 2, z)} castShadow><cylinderGeometry args={[4, 5, GROUND - top, 10]} /><meshStandardMaterial color="#3A2A1C" roughness={0.8} /></mesh>
      <mesh position={V(x - 10, top + 6, z)} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[2.5, 2.5, 22, 8]} /><meshStandardMaterial color="#9AA4B2" metalness={0.8} roughness={0.3} /></mesh>
      {snow > 0.02 && <mesh position={V(x, top - 2, z)}><sphereGeometry args={[6 + 3 * snow, 10, 8]} /><meshStandardMaterial color="#F4F8FF" transparent opacity={snow} /></mesh>}
      {towel && <mesh position={V(x - 18, top + 44, z + 4)} castShadow><boxGeometry args={[26, 78, 8]} /><meshStandardMaterial color="#5FA8D8" roughness={0.95} emissive="#1E5A86" emissiveIntensity={0.2} /></mesh>}
    </group>
  );
};
const BULBS = Array.from({ length: 26 }, (_, k) => k);
const Yard: React.FC<{ t: number; snow: number; rain: number; flash: number }> = ({ t, snow, rain, flash }) => {
  const tx = useTextures();
  const deckCol = new THREE.Color("#8C7A66").lerp(new THREE.Color("#5C5046"), rain * 0.6).lerp(new THREE.Color("#E6ECF4"), snow * 0.8);
  const R = rnd(11);
  const trees = useMemo(() => Array.from({ length: 16 }, (_, i) => ({ x: -500 + i * 140 + R() * 60, h: 420 + R() * 300, w: 110 + R() * 70, z: -1500 - R() * 300 })), []); // eslint-disable-line react-hooks/exhaustive-deps
  const FZ = -820, FH = 230;
  return (
    <group>
      <mesh position={V(490, -1400, -2600)}><planeGeometry args={[9000, 7000]} /><meshBasicMaterial map={tx.sky} color={new THREE.Color("#FFFFFF").lerp(new THREE.Color("#C8D6FF"), flash)} /></mesh>
      <mesh position={V(490, -1900, -2590)}><planeGeometry args={[8000, 5000]} /><meshBasicMaterial map={tx.stars} transparent opacity={0.9 * (1 - rain) * (1 - 0.6 * snow)} depthWrite={false} /></mesh>
      {/* the moon, right of the column above the trees (screen ≈ x 930, y 520), clear of the HUD */}
      <mesh position={V(1704, 731, -2550)}><circleGeometry args={[150, 40]} /><meshBasicMaterial color="#F3F0E3" transparent opacity={1 - 0.8 * rain} /></mesh>
      <mesh position={V(1704, 731, -2560)}><circleGeometry args={[380, 40]} /><meshBasicMaterial color="#B8C4FF" transparent opacity={0.12 * (1 - 0.8 * rain)} depthWrite={false} /></mesh>
      {trees.map((tr, i) => (
        <mesh key={i} position={V(tr.x, GROUND - tr.h / 2, tr.z)}><coneGeometry args={[tr.w, tr.h, 7]} /><meshStandardMaterial color={new THREE.Color("#0C1418").lerp(new THREE.Color("#C9D3E0"), snow * 0.5)} roughness={1} /></mesh>
      ))}
      {/* the deck */}
      <mesh position={V(490, GROUND + 20, -700)} receiveShadow><boxGeometry args={[5200, 40, 3200]} /><meshStandardMaterial color={deckCol} map={tx.deck} roughness={lerp(0.85, 0.35, rain) + 0.1 * snow} metalness={0} /></mesh>
      {/* the fence with string lights behind the four tubs */}
      <mesh position={V(490, GROUND - FH / 2, FZ)}><planeGeometry args={[3600, FH]} /><meshStandardMaterial map={tx.fence} color={new THREE.Color("#FFFFFF").lerp(new THREE.Color("#E8EEF8"), snow * 0.5)} roughness={0.9} /></mesh>
      {[-700, -300, 100, 490, 880, 1280, 1680].map((x) => <mesh key={x} position={V(x, GROUND - FH - 60, FZ + 4)}><cylinderGeometry args={[5, 5, 120, 8]} /><meshStandardMaterial color="#2A1E14" /></mesh>)}
      {BULBS.map((k) => {
        const x = -700 + k * 96, sag = 26 * Math.sin(((k % 4) / 4) * Math.PI), y = GROUND - FH - 110 + sag;
        const fl = 0.85 + 0.15 * noise2D("ibbulb", k, t * 2);
        return <group key={k}>
          <mesh position={V(x, y, FZ + 8)}><sphereGeometry args={[6, 10, 8]} /><meshBasicMaterial color="#FFD9A0" /></mesh>
          <mesh position={V(x, y, FZ + 6)}><circleGeometry args={[26 * fl, 20]} /><meshBasicMaterial color="#FFB866" transparent opacity={0.16} depthWrite={false} /></mesh>
        </group>;
      })}
      <pointLight position={V(200, GROUND - FH - 120, FZ + 120)} intensity={1.4} distance={1400} decay={0.8} color="#FFC98A" />
      <pointLight position={V(800, GROUND - FH - 120, FZ + 120)} intensity={1.4} distance={1400} decay={0.8} color="#FFC98A" />
    </group>
  );
};
const Rain: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const drops = useMemo(() => { const R = rnd(21); return Array.from({ length: 300 }, () => ({ x: -200 + R() * 1400, z: -800 + R() * 1100, ph: R(), sp: 1900 + R() * 700 })); }, []);
  if (k < 0.01) return null;
  return (
    <group>
      {drops.map((d, i) => {
        const y = -300 + ((d.ph * 1700 + t * d.sp) % 1700), x = d.x - 0.12 * (y + 300);
        return <mesh key={i} position={V(x, y, d.z)} rotation={[0, 0, -0.12]}><cylinderGeometry args={[1.3, 1.3, 46, 4, 1, true]} /><meshBasicMaterial color="#B9D4F5" transparent opacity={0.55 * k} depthWrite={false} /></mesh>;
      })}
    </group>
  );
};
const Snow: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const flakes = useMemo(() => { const R = rnd(31); return Array.from({ length: 340 }, () => ({ x: -200 + R() * 1400, z: -800 + R() * 1100, ph: R(), sp: 70 + R() * 90, r: 2.4 + R() * 3.2, w: R() * 6 })); }, []);
  if (k < 0.01) return null;
  return (
    <group>
      {flakes.map((d, i) => {
        const y = -200 + ((d.ph * 1500 + t * d.sp) % 1500), x = d.x + 22 * Math.sin(t * 0.9 + d.w);
        return <mesh key={i} position={V(x, y, d.z)}><sphereGeometry args={[d.r, 6, 5]} /><meshBasicMaterial color="#FFFFFF" transparent opacity={0.9 * k} depthWrite={false} /></mesh>;
      })}
    </group>
  );
};
// breath vapour: DISCIPLINE one slow even puff every 2.4 s; the others fast and ragged
const Breath: React.FC<{ b: Body; t: number; period: number; seed: number }> = ({ b, t, period, seed }) => {
  if (b.vis < 0.3) return null;
  const ph = ((t + seed) % period) / period;
  if (ph > 0.6) return null;
  const u = ph / 0.6, p: V3 = [b.head[0] + 6, b.head[1] + 4 - 30 * u, b.head[2] + HEAD + 10 + 40 * u];
  return <mesh position={V(...p)}><sphereGeometry args={[8 + 20 * u, 12, 10]} /><meshBasicMaterial color="#EAF6FF" transparent opacity={0.32 * (1 - u) * b.vis} depthWrite={false} /></mesh>;
};
// frost crystals on OBSESSION's head and shoulders
const FROST = (() => { const R = rnd(55); return Array.from({ length: 34 }, () => ({ a: R() * Math.PI * 2, e: R(), s: 2 + R() * 3, w: R() })); })();
const Frost: React.FC<{ b: Body; k: number }> = ({ b, k }) => {
  if (k < 0.02 || b.vis < 0.3) return null;
  const n = Math.round(FROST.length * k);
  return (
    <group>
      {FROST.slice(0, n).map((c, i) => {
        const onHead = i % 2 === 0, base = onHead ? b.head : c.w < 0.5 ? b.shL : b.shR, r = onHead ? HEAD + 1 : LIMB + 1;
        const p: V3 = [base[0] + Math.cos(c.a) * r * 0.9, base[1] - Math.abs(Math.sin(c.a)) * r * (onHead ? 0.9 : 0.6) - 2, base[2] + c.e * r];
        return <mesh key={i} position={V(...p)}><icosahedronGeometry args={[c.s, 0]} /><meshBasicMaterial color="#F2FBFF" transparent opacity={0.9 * b.vis} /></mesh>;
      })}
    </group>
  );
};
// DISCIPLINE's slow breathing halo (2.4 s): a soft cyan disc behind it
const Halo: React.FC<{ b: Body; t: number }> = ({ b, t }) => {
  if (b.vis < 0.3) return null;
  const k = 0.5 + 0.5 * Math.sin((t / 2.4) * Math.PI * 2);
  const c: V3 = [b.head[0], b.head[1] + 40, b.head[2] - 90];
  return (
    <group>
      <mesh position={V(...c)}><circleGeometry args={[(130 + 14 * k) * KS, 48]} /><meshBasicMaterial color="#38BDF8" transparent opacity={(0.08 + 0.06 * k) * b.vis} depthWrite={false} /></mesh>
      <mesh position={V(c[0], c[1] - 20, c[2] + 1)}><circleGeometry args={[(70 + 8 * k) * KS, 40]} /><meshBasicMaterial color="#BDEBFF" transparent opacity={(0.08 + 0.05 * k) * b.vis} depthWrite={false} /></mesh>
    </group>
  );
};

const Cam: React.FC<{ t: number }> = () => {
  const { camera, gl } = useThree();
  const c = camera as THREE.PerspectiveCamera;
  c.fov = FOV; c.aspect = HW / HH; c.near = 100; c.far = 8000;
  c.position.set(CAM.x, -CAM.y, D); c.lookAt(CAM.x, -CAM.y, 0);
  c.setViewOffset(2 * HW, 2 * HH, HW - CAM.x, HH - CAM.y, 1080, 1920);
  c.updateProjectionMatrix(); c.updateMatrixWorld();
  gl.shadowMap.type = THREE.PCFSoftShadowMap;
  return null;
};
const LOOK: Look[] = [
  { body: "#2B2817", rim: "#B8961A", rimW: 2.2 }, // MOTIVATION
  { body: "#2A1C12", rim: "#F97316", rimW: 2.4, crown: true }, // EGO
  { body: "#F4F4F6", head: "#FFFFFF", emissive: "#A9C4DE", ei: 0.2, rim: "#38BDF8", rimW: 3.4, band: true }, // DISCIPLINE (hero)
  { body: "#2A1416", rim: "#EF4444", rimW: 2.6, emissive: "#3A0A0A", ei: 0.3 }, // OBSESSION
];
const BREATH = [0.8, 1.1, 2.4, 0.55];
// a scramble out (GAVE UP) throws water for ~0.6 s around its freeze frame
const splashOf = (i: number, t: number) => {
  if (KIND[i] !== "GAVE UP") return 0;
  for (let d = 0; d < DAYS.length; d++) { const f = freezeAt(i, d); if (f !== null && t > f - 0.35 && t < f + 0.3) return 1 - win(t, f - 0.35, f + 0.3); }
  return 0;
};

const Scene3D: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const bodies = [0, 1, 2, 3].map((i) => bodyAt(i, t));
  const rain = rainK(t), snow = snowK(t), flash = flashK(t);
  const looks = LOOK.map((l, i) => (i === 3 ? { ...l, armGlow: 0.25 + 0.5 * tremOf(3, t) * (0.75 + 0.25 * Math.sin(t * 9)) } : l));
  return (
    <group>
      <ambientLight intensity={0.4 + 1.6 * flash} color="#B8C8E6" />
      <hemisphereLight args={["#9FB8E0", "#2A2218", 0.5 + flash]} />
      {/* the moon key: high in front, a little right; casts the figures' shadows onto the deck */}
      <directionalLight position={[490 + 500, -400 + 1400, 1600]} intensity={2.1} color="#E8F0FF" castShadow
        shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-800} shadow-camera-right={800} shadow-camera-top={900} shadow-camera-bottom={-900}
        shadow-camera-near={200} shadow-camera-far={5000} shadow-bias={-0.0004} shadow-normalBias={0.6}>
        <object3D attach="target" position={[490, -1100, 0]} />
      </directionalLight>
      <directionalLight position={[490, -200, -1600]} intensity={0.8} color="#9CC8FF" />
      {/* a soft cyan spot on the hero lane (DISCIPLINE) */}
      <spotLight position={V(LANES[HERO], 300, 600)} angle={0.3} penumbra={0.85} intensity={2.0} distance={2600} decay={0.5} color="#DDF4FF">
        <object3D attach="target" position={V(LANES[HERO], 1100, 0)} />
      </spotLight>
      <Yard t={t} snow={snow} rain={rain} flash={flash} />
      {[0, 1, 2, 3].map((i) => <Hook key={`h${i}`} i={i} snow={snow} towel={i !== HERO || bodies[HERO].towel < 0.5 || bodies[HERO].vis < 0.05} />)}
      <Halo b={bodies[HERO]} t={t} />
      {[0, 1, 2, 3].map((i) => <Tub key={`t${i}`} i={i} t={t} snow={snow} rain={rain} shake={inWater(i, t) ? tremOf(i, t) * 0.6 : 0} splash={splashOf(i, t)} />)}
      {[0, 1, 2, 3].map((i) => <Figure key={`f${i}`} b={bodies[i]} look={looks[i]} f={f} />)}
      {[0, 1, 2, 3].map((i) => <Breath key={`b${i}`} b={bodies[i]} t={t} period={BREATH[i]} seed={i * 0.37} />)}
      <Frost b={bodies[3]} k={frostOf(3, t)} />
      <Rain t={t} k={rain} />
      <Snow t={t} k={snow} />
    </group>
  );
};

export const IceBath3D: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 60, f = frame / 2;
  return (
    <AbsoluteFill style={{ backgroundColor: "#050817" }}>
      <ThreeCanvas width={IB3D.w} height={IB3D.h} shadows flat camera={{ fov: FOV, position: [CAM.x, -CAM.y, D], near: 100, far: 8000 }} gl={{ antialias: true, preserveDrawingBuffer: true }}>
        <Cam t={t} />
        <Scene3D t={t} f={f} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
