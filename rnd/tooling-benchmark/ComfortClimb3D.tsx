import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { SignatureActor as Figure, useSignatureCast } from "./SignatureActor";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  CATCH_Z, END, FOCAL, LANDING_AT, LANDING_W, LANDING_X0, LAST, PROPS, PROP_STAGE_Z, RISE, RUN, Z_BACK, Z_FRONT,
  alarmAt, bodies, camAt, cords, packOf, propAt, spoolAt, treadTop, treadX, type Body, type Cord, type PropState, type V3,
} from "../../src/templates/race/ComfortClimb";
import { clamp, lerp } from "../../src/templates/race/spec";

// Comfort Climb, full 3D (owner + Gemini pre-approval Dec 14 6:15 PM PKT; Codex's measured READY map): the staircase, the
// curtain stage, the side catch, the nine offers, the elastic spool and cords, the alarm, the pack and the two actors (CoachFlow v02
// rigs driven by the 3D skeletons from ComfortClimb.tsx) under ONE tracking lens: focal 1700 px, eye over (cx, cy) at FOCAL / zoom, so
// the z = 0 plane maps exactly as `project` in ComfortClimb.tsx and the flat labels / callouts line up. No body other than HERO
// and COMFORT, no human-shaped prop, and the backdrop takes no shadows (no phantom figures). WebGL runs only here (SwiftShader,
// --gl=swangle); bake-comfort-climb.sh bakes this to public/race/comfort-climb-3d.mp4, which production plays.
export const CC3D = { w: 1080, h: 1920, frames: Math.round(END * 60) } as const;
const FOV = (2 * Math.atan(960 / FOCAL) * 180) / Math.PI;
const V = (x: number, y: number, z = 0): V3 => [x, -y, z];

const canvasTex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
const word = (text: string, w: number, h: number, bg: string, fg: string, size: number) => canvasTex(w, h, (c) => {
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.fillStyle = fg; c.font = `900 ${size}px sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; const lines = text.split("\n");
  lines.forEach((line, i) => c.fillText(line, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size + 2, w - 18));
});
const useTextures = () => useMemo(() => ({
  feed: canvasTex(256, 480, (c) => { // a doomscroll feed: bright cards and an unread badge (no logos, no faces)
    c.fillStyle = "#0B1020"; c.fillRect(0, 0, 256, 480);
    const cols = ["#FB7869", "#59C8D1", "#F8C07F", "#248D96", "#ED6958"];
    for (let i = 0; i < 5; i++) {
      c.fillStyle = cols[i]; c.fillRect(18, 30 + i * 88, 220, 68);
      c.fillStyle = "rgba(255,255,255,0.85)"; c.fillRect(30, 44 + i * 88, 120, 10); c.fillRect(30, 62 + i * 88, 80, 8);
    }
    c.fillStyle = "#FF7564"; c.beginPath(); c.arc(224, 22, 16, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#FFFFFF"; c.font = "bold 20px sans-serif"; c.textAlign = "center"; c.fillText("99", 224, 29);
  }),
  later: word("LATER", 256, 128, "#111827", "#F9FAFB", 72),
  laterSign: word("LATER", 256, 80, "#F59E0B", "#111827", 58),
  screen: canvasTex(320, 200, (c) => { // a faceless video player: play mark and a progress bar, no brand
    const g = c.createLinearGradient(0, 0, 320, 200); g.addColorStop(0, "#196774"); g.addColorStop(1, "#15293E");
    c.fillStyle = g; c.fillRect(0, 0, 320, 200);
    c.fillStyle = "rgba(255,255,255,0.92)"; c.beginPath(); c.moveTo(138, 62); c.lineTo(138, 128); c.lineTo(192, 95); c.closePath(); c.fill();
    c.fillStyle = "#264456"; c.fillRect(30, 162, 260, 10); c.fillStyle = "#FF8273"; c.fillRect(30, 162, 200, 10);
  }),
  excuses: word("EXCUSES", 512, 288, "#FFF6EE", "#A12024", 154),
  doubt: word("SELF\nDOUBT", 512, 288, "#FFF6EE", "#63212B", 124),
  clock: canvasTex(128, 128, (c) => {
    c.fillStyle = "#FFF7ED"; c.beginPath(); c.arc(64, 64, 60, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "#1F2937"; c.lineWidth = 7; c.lineCap = "round";
    c.beginPath(); c.moveTo(64, 64); c.lineTo(64, 26); c.moveTo(64, 64); c.lineTo(92, 74); c.stroke();
  }),
  curtain: canvasTex(512, 64, (c) => {
    const g = c.createLinearGradient(0, 0, 512, 0);
    for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, i % 2 ? "#0C1723" : "#1B3142");
    c.fillStyle = g; c.fillRect(0, 0, 512, 64);
  }),
}), []);

type MatP = { color: string; emissive?: string; ei?: number; basic?: boolean; side?: THREE.Side; opacity?: number; rough?: number; metal?: number; map?: THREE.Texture };
const Mat: React.FC<MatP> = ({ color, emissive, ei = 1, basic, side = THREE.FrontSide, opacity = 1, rough = 0.5, metal = 0.05, map }) => {
  const tr = opacity < 1;
  return basic
    ? <meshBasicMaterial color={color} map={map} side={side} transparent={tr} opacity={opacity} depthWrite={!tr} toneMapped={false} />
    : <meshStandardMaterial color={color} map={map} emissive={emissive ?? "#000000"} emissiveIntensity={ei} roughness={rough} metalness={metal} side={side} transparent={tr} opacity={opacity} depthWrite={!tr} />;
};
const UP = new THREE.Vector3(0, 1, 0);
const Seg: React.FC<{ a: V3; b: V3; r: number; cast?: boolean } & MatP> = ({ a, b, r, cast = true, ...m }) => {
  const A = new THREE.Vector3(...V(...a)), B = new THREE.Vector3(...V(...b)), d = B.clone().sub(A), len = Math.max(0.01, d.length());
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize());
  return (
    <group>
      <mesh position={A.clone().add(B).multiplyScalar(0.5)} quaternion={q} castShadow={cast}><cylinderGeometry args={[r, r, len, 12, 1, true]} /><Mat {...m} /></mesh>
      <mesh position={A} castShadow={cast}><sphereGeometry args={[r, 12, 8]} /><Mat {...m} /></mesh>
      <mesh position={B} castShadow={cast}><sphereGeometry args={[r, 12, 8]} /><Mat {...m} /></mesh>
    </group>
  );
};
// Bevel the silhouette while preserving the original support surfaces and pivots.
const SoftBox: React.FC<{ size: V3; radius?: number }> = ({ size: [w, h, d], radius = 3 }) => {
  const geometry = useMemo(() => new RoundedBoxGeometry(w, h, d, 1, Math.min(radius, w / 2, h / 2, d / 2)), [w, h, d, radius]);
  React.useEffect(() => () => geometry.dispose(), [geometry]);
  return <primitive object={geometry} attach="geometry" />;
};

// ── the stage ────────────────────────────────────────────────────────────────────────────────────────────────────────────
const Stairs: React.FC = () => {
  const depth = Z_FRONT - Z_BACK, zc = (Z_FRONT + Z_BACK) / 2;
  return (
    <group>
      {Array.from({ length: LAST + 1 }, (_, k) => {
        const x0 = k * RUN, top = treadTop(k), h = 3000;
        return (
          <group key={k}>
            <mesh position={V(x0 + RUN / 2, top + h / 2, zc)} receiveShadow><boxGeometry args={[RUN + 0.4, h, depth]} /><meshStandardMaterial color="#1B2B3C" roughness={0.88} /></mesh>
            <mesh position={V(x0 + RUN / 2, top + 2, Z_FRONT - 2)}><boxGeometry args={[RUN, 4, 5]} /><meshStandardMaterial color="#78B8C4" emissive="#245960" emissiveIntensity={0.5} /></mesh>
            <mesh position={V(x0 + 2, top + RISE / 2, Z_FRONT - 2)}><boxGeometry args={[3, RISE, 4]} /><meshStandardMaterial color="#314858" /></mesh>
          </group>
        );
      })}
      {/* the landing */}
      <mesh position={V(LANDING_X0 + LANDING_W / 2, treadTop(LAST + 1) + 1500, zc)} receiveShadow><boxGeometry args={[LANDING_W, 3000, depth]} /><meshStandardMaterial color="#233949" roughness={0.85} /></mesh>
      <mesh position={V(LANDING_X0 + LANDING_W / 2, treadTop(LAST + 1) + 2, Z_FRONT - 2)}><boxGeometry args={[LANDING_W, 4, 5]} /><meshStandardMaterial color="#D2D9E6" emissive="#8A94A6" emissiveIntensity={0.6} /></mesh>
      {/* the side catch: a low rail along the back edge of every tread; rejected offers rest behind it */}
      {Array.from({ length: LAST + 1 }, (_, k) => (
        <mesh key={`c${k}`} position={V(k * RUN + RUN / 2, treadTop(k) - 7, CATCH_Z + 26)} castShadow><boxGeometry args={[RUN + 0.4, 14, 4]} /><meshStandardMaterial color="#435C6D" metalness={0.5} roughness={0.4} /></mesh>
      ))}
    </group>
  );
};
const Backdrop: React.FC<{ tex: THREE.Texture; cx: number; cy: number }> = ({ tex, cx, cy }) => {
  const t = useMemo(() => { const c = tex.clone(); c.wrapS = THREE.RepeatWrapping; c.repeat.set(9, 1); c.needsUpdate = true; return c; }, [tex]);
  return (
    // a deep curtain that follows the lens (it is far behind; moves with the camera so it always fills the frame)
    <mesh position={V(cx, cy, -1600)}>
      <planeGeometry args={[5200, 6400]} />
      <meshStandardMaterial map={t} color="#849FB7" roughness={1} />
    </mesh>
  );
};
// the warm overhead light over the landing (after he reaches it)
const Warm: React.FC<{ k: number }> = ({ k }) => {
  if (k < 0.01) return null;
  const x = LANDING_X0 + 160, y = treadTop(LAST + 1);
  return (
    <group>
      <mesh position={V(x, y - 640, -30)}><coneGeometry args={[250, 1280, 40, 1, true]} /><meshBasicMaterial color="#FDE68A" transparent opacity={0.06 * k} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} /></mesh>
      <mesh position={V(x, y - 2, 0)} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[210, 48]} /><meshBasicMaterial color="#FCD34D" transparent opacity={0.3 * k} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
      <spotLight position={V(x, y - 1300, 260)} angle={0.24} penumbra={0.7} intensity={5 * k} distance={3200} decay={0.6} color="#FFE3A0"><object3D attach="target" position={V(x, y, 0)} /></spotLight>
    </group>
  );
};

// ── the offers ───────────────────────────────────────────────────────────────────────────────────────────────────────────
type Tx = ReturnType<typeof useTextures>;
const dim = (staged: boolean) => (staged ? 0.55 : 1);
const PropMesh: React.FC<{ s: PropState; tx: Tx; t: number }> = ({ s, tx, t }) => {
  const [x, y, z] = s.p, o = s.open, k = s.tip;
  // Rotate stored signs into view while Comfort draws the offer forward.
  const draw = clamp((t - PROPS[s.i].send + 0.4) / 0.4);
  const reveal = draw * draw * (3 - 2 * draw);
  const base = <T,>(children: T) => children;
  switch (s.kind) {
    case "stool": { // a short-break stool: round cushion on three legs that fold flat when packed
      const legA = lerp(1.35, 0.18, o);
      return base(
        <group position={V(x, y, z)} rotation={[0, 0, -0.12 * k]}>
          {[0, 1, 2].map((i) => { const a = (i / 3) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 16, 32, Math.sin(a) * 16]} rotation={[Math.sin(a) * legA, 0, -Math.cos(a) * legA]} castShadow><cylinderGeometry args={[3, 3, 64, 8]} /><meshStandardMaterial color="#657887" roughness={0.7} /></mesh>; })}
          <mesh position={[0, 66, 0]} castShadow><cylinderGeometry args={[30, 30, 10, 28]} /><meshStandardMaterial color="#FA705F" roughness={0.8} emissive="#93372E" emissiveIntensity={0.3 * dim(s.staged)} /></mesh>
          <mesh position={[0, 60, 0]}><torusGeometry args={[4, 1.5, 8, 14]} /><meshStandardMaterial color="#9CA3AF" metalness={0.8} /></mesh>
        </group>,
      );
    }
    case "phone": { // a doomscroll phone on a kickstand; tip = 1 lies face-down on the tread
      return (
        <group position={V(x, y, z)} rotation={[0, -0.3, 0]}>
          <group rotation={[0, 0, -(Math.PI / 2) * k]} position={[0, 0, 0]}>
            <group position={[k * -8, 0, 0]} rotation={[0, 0, 0.12 * (1 - k)]}>
              <mesh position={[0, 76, 0]} castShadow><SoftBox size={[78, 146, 9]} /><meshStandardMaterial color="#0F172A" metalness={0.6} roughness={0.3} /></mesh>
              <mesh position={[0, 76, 4.8]}><planeGeometry args={[70, 136]} /><meshBasicMaterial map={tx.feed} toneMapped={false} color={s.staged ? "#555" : "#fff"} /></mesh>
              <mesh position={[0, 30, -14]} rotation={[0.5, 0, 0]} castShadow><boxGeometry args={[30, 60, 4]} /><meshStandardMaterial color="#334155" /></mesh>
            </group>
          </group>
          {s.lit > 0.05 && <pointLight position={[0, 80, 70]} intensity={1.3 * s.lit} distance={380} decay={1} color="#93C5FD" />}
        </group>
      );
    }
    case "clock": { // a flip clock that reads LATER
      return (
        <group position={V(x, y, z)} rotation={[0, lerp(Math.PI / 2, -0.1, reveal), 0]}>
          <mesh position={[0, 34, 0]} castShadow><SoftBox size={[96, 66, 40]} /><meshStandardMaterial color="#1F2937" roughness={0.5} /></mesh>
          <mesh position={[0, 36, 20.5]}><planeGeometry args={[84, 46]} /><meshBasicMaterial map={tx.later} toneMapped={false} color={new THREE.Color("#283D50").lerp(new THREE.Color("#ffffff"), reveal)} /></mesh>
          <mesh position={[0, 36, 20.8]}><planeGeometry args={[84, 2]} /><meshBasicMaterial color="#000" /></mesh>
        </group>
      );
    }
    case "screen": { // a faceless video screen on a stand; folds down (tip) and lies in the catch
      return (
        <group position={V(x, y, z)} rotation={[0, -0.3, 0]}>
          <mesh position={[0, 6, 0]} castShadow><SoftBox size={[60, 10, 40]} /><meshStandardMaterial color="#111827" /></mesh>
          <group position={[0, 10, 0]} rotation={[-(Math.PI / 2) * 0.92 * k, 0, 0]}>
            <mesh position={[0, 30, 0]}><boxGeometry args={[8, 60, 8]} /><meshStandardMaterial color="#111827" /></mesh>
            <group position={[0, 60 + 48 * o, 0]} scale={[lerp(0.3, 1, o), lerp(0.2, 1, o), 1]}>
              <mesh castShadow><SoftBox size={[158, 100, 8]} /><meshStandardMaterial color="#0B0B12" metalness={0.5} roughness={0.35} /></mesh>
              <mesh position={[0, 0, 4.3]}><planeGeometry args={[146, 88]} /><meshBasicMaterial map={tx.screen} toneMapped={false} color={s.lit > 0.05 ? "#fff" : "#333"} /></mesh>
            </group>
          </group>
          {s.lit > 0.05 && <pointLight position={[0, 110, 80]} intensity={1.2 * s.lit} distance={420} decay={1} color="#67E8F9" />}
        </group>
      );
    }
    case "board-excuses":
    case "board-doubt": { // a hinged A-frame board (two leaves), tip = tilted over flat
      const map = s.kind === "board-excuses" ? tx.excuses : tx.doubt;
      // The leaves meet at a top hinge, opening in depth so the front text faces the lens.
      const spread = lerp(0.03, 0.19, o);
      const yaw = (1 - reveal) * Math.PI / 2;
      return (
        <group position={V(x, y, z)} rotation={[0, yaw, Math.PI / 2 * k]}>
          <mesh position={[0, 3, 0]} castShadow><SoftBox size={[32, 6, 32]} /><Mat color="#485E70" /></mesh>
          <mesh position={[0, 59, 0]} castShadow><cylinderGeometry args={[4, 5, 112, 12]} /><Mat color="#7D929F" /></mesh>
          {[1, -1].map((sd) => (
            <group key={sd} position={[0, 116, sd * 4]} rotation={[-sd * spread, 0, 0]}>
              <mesh position={[0, -36, 0]} castShadow><SoftBox size={[120, 72, 7]} /><Mat color="#FA7767" rough={0.72} /></mesh>
              <mesh position={[0, -36, sd * 3.6]} rotation={[0, sd < 0 ? Math.PI : 0, 0]}>
                <planeGeometry args={[112, 64]} /><meshBasicMaterial map={map} toneMapped={false} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 118, 0]}><torusGeometry args={[6, 2, 8, 16]} /><Mat color="#9CA3AF" metal={0.8} /></mesh>
        </group>
      );
    }
    case "door": { // a door flat on the back of the tread: an empty alcove lit warm, LATER above; extra = door swing
      const rise = o;
      return (
        <group position={V(x, y, z)} rotation={[(1 - rise) * -Math.PI / 2, 0.25, 0]}>
          <mesh position={[0, 116, -20]}><boxGeometry args={[100, 226, 4]} /><meshStandardMaterial color="#1A1410" emissive="#F59E0B" emissiveIntensity={0.9 * s.lit} /></mesh>
          <mesh position={[-56, 116, 0]} castShadow><SoftBox size={[12, 236, 30]} /><meshStandardMaterial color="#354F61" /></mesh>
          <mesh position={[56, 116, 0]} castShadow><SoftBox size={[12, 236, 30]} /><meshStandardMaterial color="#354F61" /></mesh>
          <mesh position={[0, 240, 0]} castShadow><SoftBox size={[124, 12, 30]} /><meshStandardMaterial color="#354F61" /></mesh>
          <mesh position={[0, 266, 2]}><planeGeometry args={[110, 34]} /><meshBasicMaterial map={tx.laterSign} toneMapped={false} color={s.staged ? "#777" : "#fff"} /></mesh>
          <group position={[-50, 0, 12]} rotation={[0, -1.7 * s.extra, 0]}>
            <mesh position={[50, 116, 0]} castShadow><SoftBox size={[100, 228, 6]} /><meshStandardMaterial color="#507283" roughness={0.6} /></mesh>
            <mesh position={[88, 112, 5]}><sphereGeometry args={[5, 10, 8]} /><meshStandardMaterial color="#FCD34D" metalness={0.8} /></mesh>
          </group>
          {s.lit > 0.05 && <pointLight position={[0, 120, 40]} intensity={2.2 * s.lit} distance={360} decay={1} color="#FDBA74" />}
        </group>
      );
    }
    case "tray": { // a junk-food tray: burger and fries (no drink)
      return (
        <group position={V(x, y, z)} rotation={[0, 0.2, 0]}>
          <mesh position={[0, 3, 0]} castShadow><SoftBox size={[104, 6, 66]} /><meshStandardMaterial color="#C8473C" roughness={0.6} /></mesh>
          <group position={[-18, 6, 0]}>
            <mesh position={[0, 7, 0]} castShadow><cylinderGeometry args={[24, 23, 12, 24]} /><meshStandardMaterial color="#D97706" /></mesh>
            <mesh position={[0, 16, 0]}><cylinderGeometry args={[26, 26, 7, 24]} /><meshStandardMaterial color="#3F1D0B" /></mesh>
            <mesh position={[0, 20.5, 0]}><cylinderGeometry args={[27, 27, 2, 24]} /><meshStandardMaterial color="#FACC15" /></mesh>
            <mesh position={[0, 22, 0]} scale={[1, 0.6, 1]}><sphereGeometry args={[25, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#F59E0B" /></mesh>
          </group>
          <group position={[30, 6, 4]}>
            <mesh position={[0, 16, 0]} castShadow><cylinderGeometry args={[13, 10, 32, 4]} /><meshStandardMaterial color="#F4705F" /></mesh>
            {Array.from({ length: 6 }, (_, i) => <mesh key={i} position={[(i - 2.5) * 4, 38 + (i % 2) * 4, 0]}><boxGeometry args={[3, 20, 3]} /><meshStandardMaterial color="#FCD34D" /></mesh>)}
          </group>
        </group>
      );
    }
    case "mat": { // a fold-out mat with a pillow; extra = rolled up (it then rolls into the catch)
      const roll = s.extra, len = lerp(168, 0, roll);
      return (
        <group position={V(x, y, z)}>
          {len > 2 && <mesh position={[0, 4, -len / 2 + 84 - 84 * roll]} castShadow receiveShadow><boxGeometry args={[60, 8, len]} /><meshStandardMaterial color="#45A6B7" roughness={0.95} /></mesh>}
          {roll < 0.6 && o > 0.3 && <mesh position={[0, 12, -70]} castShadow><SoftBox size={[46, 10, 26]} /><meshStandardMaterial color="#F8FAFC" roughness={1} /></mesh>}
          <mesh position={[0, lerp(8, 16, roll), 84 - 168 * (1 - roll) * (1 - o) * 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[lerp(8, 16, roll), lerp(8, 16, roll), 60, 20]} /><meshStandardMaterial color="#247281" roughness={0.95} />
          </mesh>
        </group>
      );
    }
  }
  return null;
};
const Alarm: React.FC<{ t: number; tx: Tx }> = ({ t, tx }) => {
  const a = alarmAt(t);
  if (!a.on) return null;
  const sh = a.ring ? Math.sin(t * 60) * 0.12 : 0;
  return (
    <group position={V(...a.p)} rotation={[0, -0.4, sh]}>
      <mesh position={[0, 20, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[18, 18, 10, 24]} /><meshStandardMaterial color="#F4705F" metalness={0.4} roughness={0.35} /></mesh>
      <mesh position={[0, 20, 5.2]}><circleGeometry args={[15, 24]} /><meshBasicMaterial map={tx.clock} toneMapped={false} /></mesh>
      {[-10, 10].map((dx) => <mesh key={dx} position={[dx, 40, 0]}><sphereGeometry args={[6, 10, 8]} /><meshStandardMaterial color="#9CA3AF" metalness={0.8} roughness={0.25} /></mesh>)}
    </group>
  );
};
const Spool: React.FC<{ t: number }> = ({ t }) => {
  const p = spoolAt(t), spin = t * 6;
  return (
    <group position={V(...p)} rotation={[0, 0, spin]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[9, 9, 14, 16]} /><meshStandardMaterial color="#C8473C" roughness={0.6} /></mesh>
      {[-8, 8].map((dz) => <mesh key={dz} position={[0, 0, dz]} castShadow><cylinderGeometry args={[15, 15, 2, 20]} /><meshStandardMaterial color="#FF7365" /></mesh>).map((m, i) => <group key={i} rotation={[Math.PI / 2, 0, 0]}>{m}</group>)}
    </group>
  );
};
// an elastic cord: a sagging chain of short segments between its two endpoints
const CordMesh: React.FC<{ c: Cord }> = ({ c }) => {
  const n = 10, d = Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1], c.b[2] - c.a[2]);
  if (d < 2) return null;
  const pts = Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [lerp(c.a[0], c.b[0], u), lerp(c.a[1], c.b[1], u) + Math.sin(u * Math.PI) * c.slack * d * 0.35, lerp(c.a[2], c.b[2], u)] as V3; });
  return <group>{pts.slice(1).map((p, i) => <Seg key={i} a={pts[i]} b={p} r={c.w / 2} color="#FF7564" emissive="#AE2D24" ei={0.6} cast={false} />)}</group>;
};

// ── the actors ───────────────────────────────────────────────────────────────────────────────────────────────────────────
const Pack: React.FC<{ b: Body }> = ({ b }) => {
  const p = packOf(b), tilt = Math.atan2(b.neck[0] - b.hip[0], b.hip[1] - b.neck[1]);
  return (
    <group>
      <mesh position={V(...p.center)} rotation={[0, 0, -tilt]} castShadow><boxGeometry args={[16, 32, 26]} /><meshStandardMaterial color="#1E3A8A" roughness={0.7} /></mesh>
      <mesh position={V(...p.hook)} castShadow><torusGeometry args={[4.5, 1.6, 8, 14]} /><meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.25} /></mesh>
    </group>
  );
};

const Cam: React.FC<{ t: number }> = ({ t }) => {
  const { camera, gl } = useThree();
  const c = camera as THREE.PerspectiveCamera, k = camAt(t), e = FOCAL / k.zoom;
  c.fov = FOV; c.aspect = 1080 / 1920; c.near = 50; c.far = 9000;
  c.position.set(k.cx, -k.cy, e); c.lookAt(k.cx, -k.cy, 0);
  c.updateProjectionMatrix(); c.updateMatrixWorld();
  gl.shadowMap.type = THREE.PCFSoftShadowMap;
  return null;
};

const Scene: React.FC<{ t: number; cast: NonNullable<ReturnType<typeof useSignatureCast>> }> = ({ t, cast }) => {
  const tx = useTextures();
  const [hero, comfort] = bodies(t), cam = camAt(t);
  const warm = clamp((t - LANDING_AT) / 0.55);
  // the key light rides with the lens: high in front, a little left, so shadows fall on the treads (never on the curtain)
  const kx = cam.cx - 300, ky = cam.cy - 1500;
  return (
    <group>
      <ambientLight intensity={0.42} color="#AEB8D2" />
      <hemisphereLight args={["#8EA2C8", "#151821", 0.4]} />
      <directionalLight position={[kx, -ky, 1400]} intensity={1.9} color="#EDF2FF" castShadow
        shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-1200} shadow-camera-right={1200} shadow-camera-top={1300} shadow-camera-bottom={-1300}
        shadow-camera-near={100} shadow-camera-far={6000} shadow-bias={-0.0004} shadow-normalBias={0.6}>
        <object3D attach="target" position={[cam.cx, -cam.cy, 0]} />
      </directionalLight>
      <directionalLight position={[cam.cx + 600, -(cam.cy - 300), -1800]} intensity={0.6} color="#A5B4FC" />
      <Backdrop tex={tx.curtain} cx={cam.cx} cy={cam.cy} />
      <Stairs />
      <Warm k={warm} />
      {PROPS.map((_, i) => { const s = propAt(i, t); return <PropMesh key={i} s={s} tx={tx} t={t} />; })}
      <Alarm t={t} tx={tx} />
      <Spool t={t} />
      {cords(t).map((c, i) => <CordMesh key={i} c={c} />)}
      <Figure body={comfort} rig={cast.comfort} t={t} rival />
      <Figure body={hero} rig={cast.hero} t={t} />
      <Pack b={hero} />
    </group>
  );
};

export const ComfortClimb3D: React.FC = () => {
  const frame = useCurrentFrame();
  const cast = useSignatureCast();
  if (!cast) return null;
  return (
    <AbsoluteFill style={{ backgroundColor: "#07090F" }}>
      <ThreeCanvas width={CC3D.w} height={CC3D.h} shadows flat camera={{ fov: FOV, position: [540, -960, FOCAL], near: 50, far: 9000 }} gl={{ antialias: true, preserveDrawingBuffer: true }}>
        <Cam t={frame / 60} />
        <Scene t={frame / 60} cast={cast} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
