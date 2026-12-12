import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { noise2D } from "@remotion/noise";
import { BAR, BAR_R, END, GROUND, KS, L, bodyAt, rainK, snowK, type Body, type V3 } from "../../src/templates/race/OneBar";
import { clamp, lerp, smooth } from "../../src/templates/race/spec";

// One Bar, full 3D (owner Dec 12: every character and the whole set in 3D; Gemini Dec 12 10:26 PM [SCRIPT APPROVED FOR CLAUDE
// CODE: ONE BAR]): the three fighters (capsule limbs on true 3D skeletons from OneBar.tsx — knees bend toward the camera, elbows
// flare out), the steel bar on its two posts, the rubber mat, the park (fence, lamps, trees, sky), the phone, rain, snow, sparks
// and the breathing halo are Three.js geometry under ONE locked perspective camera (the fixed 1× wide). The camera's z = 0 plane
// maps 1:1 onto the 1080×1920 screen, so the flat counter cards / bubbles / HUD drawn by production line up exactly. WebGL runs
// only here (SwiftShader, --gl=swangle); bake-one-bar.sh bakes this to public/race/one-bar-3d.mp4, which production plays.
export const OB3D = { w: 1080, h: 1920, frames: Math.round(END * 60) } as const;
const D = 1450, FOV = (2 * Math.atan(960 / D) * 180) / Math.PI;
const V = (x: number, y: number, z = 0): V3 => [x, -y, z];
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
      g.addColorStop(0, "#070B1C"); g.addColorStop(0.55, "#16204A"); g.addColorStop(0.82, "#3B2F5C"); g.addColorStop(1, "#6B4A5E");
      c.fillStyle = g; c.fillRect(0, 0, 64, 512);
    }),
    stars: canvasTex(512, 512, (c) => {
      c.clearRect(0, 0, 512, 512);
      for (let i = 0; i < 220; i++) { const a = 0.4 + 0.6 * R(); c.fillStyle = `rgba(255,255,255,${a})`; c.fillRect(R() * 512, R() * 420, 1.6, 1.6); }
    }, 3, 1),
    fence: canvasTex(64, 64, (c) => {
      c.clearRect(0, 0, 64, 64); c.strokeStyle = "rgba(170,180,196,0.55)"; c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(64, 64); c.moveTo(64, 0); c.lineTo(0, 64); c.stroke();
    }, 40, 7),
    ground: canvasTex(256, 256, (c) => {
      c.fillStyle = "#C4C8D0"; c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 900; i++) { const v = 150 + Math.floor(R() * 60); c.fillStyle = `rgb(${v},${v + 3},${v + 8})`; c.fillRect(R() * 256, R() * 256, 2, 2); }
    }, 10, 10),
    mat: canvasTex(128, 128, (c) => {
      c.fillStyle = "#D8DCE4"; c.fillRect(0, 0, 128, 128);
      c.strokeStyle = "#8A909C"; c.lineWidth = 3; c.strokeRect(1.5, 1.5, 125, 125);
    }, 8, 3),
  };
}, []);

// ── primitives ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const UP = new THREE.Vector3(0, 1, 0);
const Seg: React.FC<{ a: V3; b: V3; r: number; color: string; emissive?: string; ei?: number; basic?: boolean; side?: THREE.Side; shadow?: boolean; opacity?: number }> = ({ a, b, r, color, emissive, ei = 1, basic, side = THREE.FrontSide, shadow = true, opacity = 1 }) => {
  const A = new THREE.Vector3(...V(...a)), B = new THREE.Vector3(...V(...b)), d = B.clone().sub(A), len = Math.max(0.01, d.length());
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize());
  const mid = A.clone().add(B).multiplyScalar(0.5);
  const tr = opacity < 1;
  const mat = basic
    ? <meshBasicMaterial color={color} side={side} transparent={tr} opacity={opacity} depthWrite={!tr} />
    : <meshStandardMaterial color={color} emissive={emissive ?? "#000000"} emissiveIntensity={ei} roughness={0.42} metalness={0.08} />;
  return (
    <group>
      <mesh position={mid} quaternion={q} castShadow={shadow && !basic}><cylinderGeometry args={[r, r, len, 16, 1, true]} />{mat}</mesh>
      <mesh position={B} castShadow={shadow && !basic}><sphereGeometry args={[r, 16, 12]} />{mat}</mesh>
      <mesh position={A} castShadow={shadow && !basic}><sphereGeometry args={[r, 16, 12]} />{mat}</mesh>
    </group>
  );
};
const Ball: React.FC<{ p: V3; r: number; color: string; emissive?: string; ei?: number; basic?: boolean; opacity?: number; side?: THREE.Side; shadow?: boolean }> = ({ p, r, color, emissive, ei = 1, basic, opacity = 1, side = THREE.FrontSide, shadow = true }) => (
  <mesh position={V(...p)} castShadow={shadow && !basic}>
    <sphereGeometry args={[r, 24, 18]} />
    {basic ? <meshBasicMaterial color={color} transparent={opacity < 1} opacity={opacity} side={side} depthWrite={opacity >= 1} />
      : <meshStandardMaterial color={color} emissive={emissive ?? "#000000"} emissiveIntensity={ei} roughness={0.38} />}
  </mesh>
);

// ── the fighters ────────────────────────────────────────────────────────────────────────────────────────────────────────
type Look = { body: string; emissive?: string; ei?: number; rim: string; rimW: number; band?: boolean; armGlow?: number; head?: string };
const LIMB = 10 * KS, TORSO_R = 13 * KS, HEAD = L.head;
const jitter = (p: V3, k: number, f: number, s: number): V3 => (k > 0.02 ? [p[0] + Math.sin(f * 2.9 + s) * k * 4, p[1] + Math.sin(f * 3.7 + s * 1.7) * k * 3, p[2]] : p);
const Fighter: React.FC<{ b: Body; look: Look; f: number }> = ({ b, look, f }) => {
  // trembling moves the elbows, knees, shoulders and head; the hands on the bar and the feet on the ground never slide
  const tr = b.trem;
  const sL = jitter(b.shL, tr * 0.6, f, 1), sR = jitter(b.shR, tr * 0.6, f, 2), eL = jitter(b.elL, tr, f, 3), eR = jitter(b.elR, tr, f, 4);
  const kL = jitter(b.knL, tr * 0.5, f, 5), kR = jitter(b.knR, tr * 0.5, f, 6), hd = jitter(b.head, tr * 0.4, f, 7);
  const nk: V3 = [(sL[0] + sR[0]) / 2, (sL[1] + sR[1]) / 2 - 2, (sL[2] + sR[2]) / 2];
  const hand = (h: V3, e: V3, grip: boolean) => grip ? h : h; // a gripping hand sits on the bar's centre line
  const hL = hand(b.haL, eL, b.grip[0]), hR = hand(b.haR, eR, b.grip[1]);
  const glow = look.armGlow ?? 0;
  const arm = glow > 0.03 ? { color: "#5A1212", emissive: "#EF4444", ei: glow } : { color: look.body, emissive: look.emissive, ei: look.ei };
  const body = { color: look.body, emissive: look.emissive, ei: look.ei };
  const segs = (r: number, p: Omit<React.ComponentProps<typeof Seg>, "a" | "b" | "r">, ap = p) => (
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
  return (
    <group>
      {/* the rim: a slightly larger back-faced shell in the fighter's colour */}
      {segs(LIMB + look.rimW, { color: look.rim, basic: true, side: THREE.BackSide, shadow: false })}
      <Ball p={hd} r={HEAD + look.rimW} color={look.rim} basic side={THREE.BackSide} shadow={false} />
      {segs(LIMB, body, arm)}
      <Ball p={hd} r={HEAD} color={look.head ?? look.body} emissive={look.emissive} ei={look.ei} />
      <Ball p={hL} r={LIMB * 1.35} color={glow > 0.03 ? "#5A1212" : look.body} emissive={glow > 0.03 ? "#EF4444" : look.emissive} ei={glow > 0.03 ? glow : look.ei} />
      <Ball p={hR} r={LIMB * 1.35} color={glow > 0.03 ? "#5A1212" : look.body} emissive={glow > 0.03 ? "#EF4444" : look.emissive} ei={glow > 0.03 ? glow : look.ei} />
      {look.band && (() => {
        const tilt = Math.atan2(hd[0] - nk[0], nk[1] - hd[1]);
        return <mesh position={V(hd[0], hd[1] - 8, hd[2])} rotation={[Math.PI / 2, 0, -tilt]}><torusGeometry args={[HEAD + 1, 4, 10, 32]} /><meshBasicMaterial color="#38BDF8" /></mesh>;
      })()}
    </group>
  );
};

// ── the set ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
const POSTS = [70, 910];
const Bar: React.FC = () => (
  <group>
    <mesh position={V(490, BAR, 0)} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
      <cylinderGeometry args={[BAR_R, BAR_R, POSTS[1] - POSTS[0] + 30, 24]} />
      <meshStandardMaterial color="#C9CED8" roughness={0.22} metalness={0.9} />
    </mesh>
    {POSTS.map((x) => (
      <group key={x}>
        <mesh position={V(x, (BAR + GROUND) / 2 - 10, 0)} castShadow receiveShadow>
          <cylinderGeometry args={[16, 16, GROUND - BAR + 20, 20]} />
          <meshStandardMaterial color="#2E3440" roughness={0.45} metalness={0.7} />
        </mesh>
        <mesh position={V(x, BAR - 14, 0)}><sphereGeometry args={[19, 18, 12]} /><meshStandardMaterial color="#2E3440" roughness={0.45} metalness={0.7} /></mesh>
        <mesh position={V(x, GROUND - 4, 0)} receiveShadow><cylinderGeometry args={[34, 38, 8, 24]} /><meshStandardMaterial color="#1E222A" roughness={0.6} metalness={0.5} /></mesh>
      </group>
    ))}
  </group>
);
const LAMP_Y = 470; // lamp heads (screen y at z = 0 scale): high on the frame edges, outside the action column
const Lamp: React.FC<{ x: number; z: number; t: number; seed: number; dir: 1 | -1 }> = ({ x, z, t, seed, dir }) => {
  const fl = 0.93 + 0.07 * noise2D("oblamp", seed, t * 3);
  const hx = x + dir * 40, h = GROUND - LAMP_Y;
  return (
    <group>
      <mesh position={V(x, GROUND - h / 2, z)}><cylinderGeometry args={[7, 9, h, 10]} /><meshStandardMaterial color="#1B1F27" roughness={0.6} metalness={0.6} /></mesh>
      <mesh position={V(x + dir * 20, LAMP_Y, z)} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[4, 4, 44, 8]} /><meshStandardMaterial color="#1B1F27" /></mesh>
      <mesh position={V(hx, LAMP_Y + 12, z)}><sphereGeometry args={[13, 16, 12]} /><meshBasicMaterial color="#FFE6B0" /></mesh>
      {[120, 75, 42].map((r, i) => <mesh key={r} position={V(hx, LAMP_Y + 12, z - 3 + i)}><circleGeometry args={[r * fl, 40]} /><meshBasicMaterial color="#FFB866" transparent opacity={0.05 + 0.03 * i} depthWrite={false} /></mesh>)}
      <pointLight position={V(hx, LAMP_Y + 30, z + 40)} intensity={2.6 * fl} distance={1800} decay={0.6} color="#FFC98A" />
    </group>
  );
};
const Park: React.FC<{ t: number; snow: number; rain: number }> = ({ t, snow, rain }) => {
  const tx = useTextures();
  const groundCol = new THREE.Color("#5E6676").lerp(new THREE.Color("#3E4656"), rain * 0.7).lerp(new THREE.Color("#E8EEF6"), snow);
  const matCol = new THREE.Color("#3C4250").lerp(new THREE.Color("#2E3442"), rain * 0.6).lerp(new THREE.Color("#D9E1EC"), snow * 0.85);
  const R = rnd(11);
  const trees = useMemo(() => Array.from({ length: 14 }, (_, i) => ({ x: -260 + i * 120 + R() * 50, h: 260 + R() * 220, w: 90 + R() * 60, z: -820 - R() * 160 })), []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group>
      <mesh position={V(540, 100, -1900)}><planeGeometry args={[4400, 4600]} /><meshBasicMaterial map={tx.sky} /></mesh>
      <mesh position={V(540, -150, -1890)}><planeGeometry args={[4200, 2300]} /><meshBasicMaterial map={tx.stars} transparent opacity={0.85 - 0.5 * rain} depthWrite={false} /></mesh>
      {/* the moon */}
      {/* the moon, high in the top-left sky (screen ≈ x 200, y 160), clear of the HUD, the counter cards and every head */}
      <mesh position={V(-233, -858, -1850)}><circleGeometry args={[80, 40]} /><meshBasicMaterial color="#F3F0E3" /></mesh>
      <mesh position={V(-233, -858, -1855)}><circleGeometry args={[200, 40]} /><meshBasicMaterial color="#B8C4FF" transparent opacity={0.12} depthWrite={false} /></mesh>
      {/* distant tree line (dark cones) */}
      {trees.map((tr, i) => (
        <mesh key={i} position={V(tr.x, GROUND - tr.h / 2, tr.z)}><coneGeometry args={[tr.w, tr.h, 7]} /><meshStandardMaterial color={new THREE.Color("#111A1F").lerp(new THREE.Color("#C9D3E0"), snow * 0.45)} roughness={1} /></mesh>
      ))}
      {/* the ground: asphalt path + a rubber training mat under the bar */}
      <mesh position={V(540, GROUND + 20, -500)} receiveShadow><boxGeometry args={[5000, 40, 3600]} /><meshStandardMaterial color={groundCol} map={tx.ground} roughness={lerp(0.92, 0.45, rain) + 0.3 * snow} metalness={0} /></mesh>
      <mesh position={V(490, GROUND + 1, 40)} receiveShadow><boxGeometry args={[980, 6, 300]} /><meshStandardMaterial color={matCol} map={tx.mat} roughness={0.85 - 0.4 * rain} /></mesh>
      {/* chain-link fence behind the bar */}
      <mesh position={V(540, GROUND - 170, -380)}><planeGeometry args={[2600, 340]} /><meshBasicMaterial map={tx.fence} transparent depthWrite={false} /></mesh>
      {[-560, -200, 160, 520, 880, 1240, 1600].map((x) => (
        <mesh key={x} position={V(x, GROUND - 170, -380)}><cylinderGeometry args={[5, 5, 340, 8]} /><meshStandardMaterial color="#59606E" metalness={0.6} roughness={0.4} /></mesh>
      ))}
      <mesh position={V(540, GROUND - 340, -380)} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[4, 4, 2600, 8]} /><meshStandardMaterial color="#6B7280" metalness={0.6} roughness={0.4} /></mesh>
      <Lamp x={-60} z={-300} t={t} seed={1} dir={1} />
      <Lamp x={1140} z={-300} t={t} seed={2} dir={-1} />
    </group>
  );
};
const Rain: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const drops = useMemo(() => { const R = rnd(21); return Array.from({ length: 260 }, () => ({ x: -100 + R() * 1280, z: -700 + R() * 1000, ph: R(), sp: 1900 + R() * 700 })); }, []);
  if (k < 0.01) return null;
  return (
    <group>
      {drops.map((d, i) => {
        const y = -200 + ((d.ph * 1700 + t * d.sp) % 1700), x = d.x - 0.12 * (y + 200);
        const p0 = V(x, y, d.z);
        return <mesh key={i} position={p0} rotation={[0, 0, -0.12]}><cylinderGeometry args={[1.3, 1.3, 46, 4, 1, true]} /><meshBasicMaterial color="#B9D4F5" transparent opacity={0.55 * k} depthWrite={false} /></mesh>;
      })}
    </group>
  );
};
const Snow: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const flakes = useMemo(() => { const R = rnd(31); return Array.from({ length: 320 }, () => ({ x: -100 + R() * 1280, z: -700 + R() * 1000, ph: R(), sp: 70 + R() * 90, r: 2.4 + R() * 3.2, w: R() * 6 })); }, []);
  if (k < 0.01) return null;
  return (
    <group>
      {flakes.map((d, i) => {
        const y = -100 + ((d.ph * 1450 + t * d.sp) % 1450), x = d.x + 22 * Math.sin(t * 0.9 + d.w);
        return <mesh key={i} position={V(x, y, d.z)}><sphereGeometry args={[d.r, 6, 5]} /><meshBasicMaterial color="#FFFFFF" transparent opacity={0.9 * k} depthWrite={false} /></mesh>;
      })}
    </group>
  );
};
// heat sparks off OBSESSION's straining grip / shoulders (no blood anywhere)
const Sparks: React.FC<{ b: Body; t: number; k: number; seed: number }> = ({ b, t, k, seed }) => {
  if (k < 0.05) return null;
  const R = rnd(seed);
  return (
    <group>
      {Array.from({ length: 14 }, (_, i) => {
        const src = i % 3 === 0 ? b.haL : i % 3 === 1 ? b.haR : (i % 2 ? b.shL : b.shR);
        const life = 0.7, ph = (t / life + R()) % 1, ang = R() * Math.PI * 2, sp = 40 + R() * 60;
        const p: V3 = [src[0] + Math.cos(ang) * sp * ph, src[1] - 30 * ph + 80 * ph * ph * (R() - 0.2), src[2] + 20 + R() * 20];
        return <mesh key={i} position={V(...p)}><sphereGeometry args={[2.6 + 1.5 * (1 - ph), 6, 5]} /><meshBasicMaterial color={i % 2 ? "#FFB347" : "#FF5A3C"} transparent opacity={k * (1 - ph)} depthWrite={false} /></mesh>;
      })}
    </group>
  );
};
const Phone: React.FC<{ b: Body; k: number }> = ({ b, k }) => {
  if (k < 0.02) return null;
  const p: V3 = [(b.haL[0] + b.haR[0]) / 2, (b.haL[1] + b.haR[1]) / 2 - 6, (b.haL[2] + b.haR[2]) / 2 + 6];
  return (
    <group>
      <mesh position={V(...p)} rotation={[-0.9, 0, 0]}><boxGeometry args={[30 * KS, 52 * KS, 5]} /><meshStandardMaterial color="#101114" /></mesh>
      <mesh position={V(p[0], p[1] - 1, p[2] + 3)} rotation={[-0.9, 0, 0]}><planeGeometry args={[26 * KS, 46 * KS]} /><meshBasicMaterial color="#9FD4FF" transparent opacity={k} /></mesh>
      <pointLight position={V(p[0], p[1] - 40, p[2] + 40)} intensity={1.6 * k} distance={260} decay={1} color="#7CC4FF" />
    </group>
  );
};
// DISCIPLINE's slow breathing halo (2.4 s): a soft cyan disc behind it
const Halo: React.FC<{ b: Body; t: number }> = ({ b, t }) => {
  const k = 0.5 + 0.5 * Math.sin((t / 2.4) * Math.PI * 2);
  const c: V3 = [(b.head[0] + b.hip[0]) / 2, (b.head[1] + b.hip[1]) / 2 + 30, -70];
  return (
    <group>
      <mesh position={V(...c)}><circleGeometry args={[(200 + 20 * k) * KS, 48]} /><meshBasicMaterial color="#38BDF8" transparent opacity={0.07 + 0.05 * k} depthWrite={false} /></mesh>
      <mesh position={V(c[0], c[1] - 40, -69)}><circleGeometry args={[(110 + 10 * k) * KS, 40]} /><meshBasicMaterial color="#BDEBFF" transparent opacity={0.07 + 0.04 * k} depthWrite={false} /></mesh>
    </group>
  );
};

const Cam: React.FC = () => {
  const { camera, gl } = useThree();
  const c = camera as THREE.PerspectiveCamera;
  c.fov = FOV; c.aspect = 1080 / 1920; c.near = 100; c.far = 5000;
  c.position.set(540, -960, D); c.lookAt(540, -960, 0); c.updateProjectionMatrix(); c.updateMatrixWorld();
  gl.shadowMap.type = THREE.PCFSoftShadowMap;
  return null;
};
const HERO: Look = { body: "#F4F4F6", head: "#FFFFFF", emissive: "#A9C4DE", ei: 0.18, rim: "#38BDF8", rimW: 3.4, band: true };

const Scene3D: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const mot = bodyAt(0, t), dis = bodyAt(1, t), obs = bodyAt(2, t);
  const rain = rainK(t), snow = snowK(t);
  const obsLook: Look = { body: "#2A1416", rim: "#EF4444", rimW: 2.6, armGlow: 0.35 + 0.65 * obs.strain * (0.75 + 0.25 * Math.sin(t * 9)), emissive: "#3A0A0A", ei: 0.3 };
  const motLook: Look = { body: "#2B2817", rim: "#B8961A", rimW: 2.2, emissive: mot.phone > 0.05 ? "#1E4A70" : "#000000", ei: 0.5 * mot.phone };
  const grindSpark = obs.strain > 0.9 ? 1 : 0;
  const cramp = smooth(win(t, 39.4, 39.55)) * (1 - smooth(win(t, 40.2, 40.6)));
  return (
    <group>
      <ambientLight intensity={0.42} color="#B8C2D6" />
      <hemisphereLight args={["#AFC3E0", "#2A2218", 0.55]} />
      {/* the key light: high in front, a little left; casts every figure's shadow onto the mat */}
      <directionalLight position={[540 - 420, -960 + 1300, 1500]} intensity={2.4} color="#FFF3E2" castShadow
        shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-700} shadow-camera-right={700} shadow-camera-top={900} shadow-camera-bottom={-900}
        shadow-camera-near={200} shadow-camera-far={4000} shadow-bias={-0.0004} shadow-normalBias={0.6}>
        <object3D attach="target" position={[490, -950, 0]} />
      </directionalLight>
      {/* a cool rim from behind + a soft cyan fill on the hero lane */}
      <directionalLight position={[540, -300, -1200]} intensity={0.9} color="#9CC8FF" />
      <spotLight position={V(490, 300, 700)} angle={0.38} penumbra={0.8} intensity={2.2} distance={2600} decay={0.5} color="#DDF4FF">
        <object3D attach="target" position={V(490, 900, 0)} />
      </spotLight>
      <Park t={t} snow={snow} rain={rain} />
      <Bar />
      <Halo b={dis} t={t} />
      <Fighter b={mot} look={motLook} f={f} />
      <Fighter b={dis} look={HERO} f={f} />
      <Fighter b={obs} look={obsLook} f={f} />
      <Phone b={mot} k={mot.phone} />
      <Sparks b={obs} t={t} k={Math.max(0.35 * obs.strain, grindSpark, cramp)} seed={5} />
      <Rain t={t} k={rain} />
      <Snow t={t} k={snow} />
    </group>
  );
};

export const OneBar3D: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 60, f = frame / 2;
  return (
    <AbsoluteFill style={{ backgroundColor: "#070B1C" }}>
      <ThreeCanvas width={OB3D.w} height={OB3D.h} shadows flat camera={{ fov: FOV, position: [540, -960, D], near: 100, far: 5000 }} gl={{ antialias: true, preserveDrawingBuffer: true }}>
        <Cam />
        <Scene3D t={t} f={f} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
