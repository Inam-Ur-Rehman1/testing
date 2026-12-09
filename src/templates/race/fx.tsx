import React, { createContext, useContext } from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { sans } from "../../fonts";
import { rand } from "../../components/Draw";
import { joints, type Pose } from "../viral/rig";
import { textWidth } from "../viral/textfit";
import { SAFE } from "../viral/layout";
import { ACCENTS, BODY_HALF, CALM_HZ, STAGE_MID, TICK, clamp, easeOut, rgba, shade, smooth, type Accent, type Cam, type Prop, type Weather } from "./spec";
import { BOARD, COL, HUD, JUMP_BAND, LINE, OFF_WHITE, OFF_WHITE_RGB, PAD, PILL, PILL_H, WORD_GAP, ZONE, boardLayout, calloutLayout, headerLayout, jumpLayout, mute, pillWidth, promptLayout, stackPills, stampLayout, tooClose, type Box, type PillIn, type TagSpot } from "./zones";

const P = (x: number) => Math.round(x * 10) / 10;
export const measure = (t: string, s: number, tr?: number) => textWidth(t, s, tr);

// ── clock, springs, camera ───────────────────────────────────────────────────────────────────────────────────────────
// The race clock in ticks of 1/30 s — continuous, so at 60 fps every motion is sampled twice as often (see spec.ts).
export const useTick = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (frame * TICK) / fps;
};
// a snappy spring (0 → 1, slight overshoot) measured in ticks — callouts, cards and counter milestones pop with it
export const pop = (t: number, config: { damping: number; stiffness: number; mass?: number } = { damping: 10, stiffness: 300, mass: 0.6 }) =>
  t <= 0 ? 0 : spring({ frame: t, fps: TICK, config });
// ticks since `key` last changed (a counter milestone, a new leader…), up to `span` ticks back; undefined when it didn't
export const popAgeOf = (key: (t: number) => number | string, f: number, span = 24) => {
  const f0 = Math.floor(f);
  for (let k = 0; k <= span; k++) {
    const t = f0 - k;
    if (t < 1) return undefined;
    if (key(t) !== key(t - 1)) return f - t;
  }
  return undefined;
};
export const popScale = (age: number | undefined, amount: number) => (age === undefined || age > 24 ? 1 : 1 + amount * (1 - pop(age)));

// the camera (screen = (scene − cam) × z + (540, 850) + shake): in-scene labels use it to stay inside Zone B
export type CamState = Cam & { sx: number; sy: number };
export const CamContext = createContext<CamState>({ x: 540, y: STAGE_MID, z: 1, sx: 0, sy: 0 });
export const useCam = () => useContext(CamContext);
export const toScreen = (c: CamState, x: number, y: number) => ({ x: (x - c.x) * c.z + 540 + c.sx, y: (y - c.y) * c.z + STAGE_MID + c.sy });
// the scene-x shift that keeps a w-wide head pill centred at x inside the x 120–920 column on screen (0 when it already fits)
export const pillShift = (c: CamState, x: number, w: number) => {
  const p0 = toScreen(c, x - w / 2, 0), p1 = toScreen(c, x + w / 2, 0);
  return (Math.max(0, COL.left + 4 - p0.x) - Math.max(0, p1.x - (COL.right - 4))) / c.z;
};
// 1 while a scene box sits inside Zone B and the x 120–920 column on screen, fading to 0 within 24 px outside it
export const zoneFade = (c: CamState, b: Box) => {
  const p0 = toScreen(c, b.x, b.y), p1 = toScreen(c, b.x + b.w, b.y + b.h);
  const over = Math.max(ZONE.B.top - p0.y, p1.y - ZONE.B.bottom, COL.left - p0.x, p1.x - COL.right, 0);
  return clamp(1 - over / 24);
};

// ── racers ───────────────────────────────────────────────────────────────────────────────────────────────────────────
// Colour-coded stickman on the shared rig skeleton with a soft outer rim glow. Single-focus colour hierarchy (user,
// 2026-12-03): the focal racer of the beat (`focus`) keeps its full colour and wears a neon rim in the beat's accent
// (gold / cyan / crimson); everyone else is drawn in a muted version of their colour. `mystery` = dark silhouette with a
// glowing rim (the ??? racer). `strain` 0..1 (the last seconds before a fail): trembling limbs, crimson arms, sweat drops.
// Signature props (user, 2026-12-04): `prop` crown / headband / aura; `rage` 0..1 = the aura's strength (red glow, sparks,
// trembling limbs); `lost` = ticks since the fail (the crown tumbles off the head).
// Chaotic personality contrast (user, 2026-12-07): `speed` 0..1 = hyper-speed afterimages + speed lines trailing opposite
// `trail` (the unit direction of travel); `fury` 0..1 = a violent tremble, a pulsing anger mark and steam puffs; `calm` 0..1 =
// a slow, even breathing halo (the steady winner never trembles); `dizzy` 0..1 = stars circling the head after a wipe-out;
// `spin` = a tumble (degrees) round the hip, or round `pivot` (scene x / y) when given.
export type ChaosLook = { speed?: number; trail?: [number, number]; fury?: number; calm?: number; dizzy?: number; spin?: number; pivot?: [number, number] };
export const Racer: React.FC<{ pose: Pose; color: string; focus?: Accent | null; glow?: number; dim?: number; mystery?: boolean; groundY?: number; hand?: (h: number[]) => React.ReactNode; strain?: number; prop?: Prop; rage?: number; lost?: number; chaos?: ChaosLook }> = ({ pose, color, focus = null, glow = 1, dim = 1, mystery = false, groundY, hand, strain = 0, prop, rage = 0, lost = -1, chaos = {} }) => {
  const f = useTick();
  const { speed = 0, trail = [0, -1], fury = 0, calm = 0, dizzy = 0, spin = 0, pivot } = chaos;
  const tr = calm > 0.5 && strain < 0.05 ? 0 : 5 * Math.max(strain, prop === "aura" ? rage * rage * 0.8 : 0, 1.4 * fury), jit = (a: number, b: number) => (tr > 0.05 ? Math.sin(f * a + b) * tr : 0);
  const shake = (v: [number, number] | undefined, k: number): [number, number] | undefined => (v ? [v[0] + jit(2.9, k), v[1] + jit(3.7, k + 1)] : v);
  const j = joints(tr > 0.05 ? { ...pose, armF: shake(pose.armF, 1), armB: shake(pose.armB, 2), legF: shake(pose.legF, 3), legB: shake(pose.legB, 4) } : pose);
  const w = 15 * j.s, wt = 19 * j.s;
  const c = focus ? color : mute(color);
  const rimC = focus ? ACCENTS[focus] : c;
  const front = mystery ? "rgb(16,17,22)" : `rgb(${c})`, back = mystery ? "rgb(9,10,13)" : `rgb(${shade(c, 0.55)})`;
  const seg = (a: number[], b: number[], cc: number[], stroke: string, width: number) => (
    <path d={`M ${P(a[0])} ${P(a[1])} L ${P(b[0])} ${P(b[1])} L ${P(cc[0])} ${P(cc[1])}`} fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
  );
  const body = (rim: boolean) => {
    const e = rim ? (focus ? 9 : 7) * j.s : 0, cF = rim ? rgba(rimC, 0.95) : front, cB = rim ? rgba(rimC, 0.7) : back;
    return (
      <g>
        {seg(j.sh, j.aB.e, j.aB.h, cB, w + e)}
        {seg(j.hip, j.lB.k, j.lB.ft, cB, w + e)}
        <line x1={P(j.hip[0])} y1={P(j.hip[1])} x2={P(j.sh[0])} y2={P(j.sh[1])} stroke={cF} strokeWidth={wt + e} strokeLinecap="round" />
        {seg(j.hip, j.lF.k, j.lF.ft, cF, w + e)}
        {seg(j.sh, j.aF.e, j.aF.h, cF, w + e)}
        <circle cx={P(j.head[0])} cy={P(j.head[1])} r={22 * j.s + e / 2} fill={cF} />
      </g>
    );
  };
  // soft outer rim glow on everyone; the focal racer's rim is the neon accent of the beat
  const auraK = prop === "aura" ? rage : 0;
  const base = glow <= 0.02 ? "" : focus
    ? `drop-shadow(0 0 ${P(5 * j.s)}px ${rgba(rimC, 0.95)}) drop-shadow(0 0 ${P(18 * j.s * glow)}px ${rgba(rimC, 0.85)})`
    : `drop-shadow(0 0 ${P(9 * j.s * glow)}px ${rgba(c, 0.5)})`;
  // the aura: a red heat halo that pulses harder as the burnout nears
  const filter = (auraK > 0.02 ? `drop-shadow(0 0 ${P((10 + 22 * auraK) * j.s)}px ${rgba(AURA, P(0.35 + 0.5 * auraK * (0.8 + 0.2 * Math.sin(f / 2.4))))}) ` : "") + base || undefined;
  const ghostC = rgba(c, 1);
  return (
    <g opacity={dim} style={{ filter }} transform={spin ? `rotate(${P(spin)} ${P((pivot ?? j.hip)[0])} ${P((pivot ?? j.hip)[1])})` : undefined}>
      {groundY !== undefined && !spin && <ellipse cx={P(j.hip[0])} cy={groundY + 3} rx={62 * j.s} ry={10 * j.s} fill="#000" opacity={0.55} />}
      {calm > 0.02 && <CalmHalo j={j} k={calm} f={f} />}
      {speed > 0.02 && <SpeedTrail j={j} k={speed} trail={trail} f={f} color={ghostC} ghost={(dx, dy, o) => <g key={`${dx}`} transform={`translate(${P(dx)} ${P(dy)})`} opacity={o}>{body(false)}</g>} />}
      {(mystery || focus) && body(true)}
      {body(false)}
      {!mystery && <circle cx={P(j.head[0] - 6 * j.s)} cy={P(j.head[1] - 7 * j.s)} r={7 * j.s} fill="#fff" opacity={0.35} />}
      {strain > 0.05 && (
        <g style={{ filter: `drop-shadow(0 0 ${P(10 * j.s)}px ${rgba(ACCENTS.crimson, 0.95)})` }} opacity={strain * (0.65 + 0.35 * Math.sin(f / 2.2))}>
          {seg(j.sh, j.aF.e, j.aF.h, `rgb(${ACCENTS.crimson})`, w * 0.62)}
          {seg(j.sh, j.aB.e, j.aB.h, `rgb(${ACCENTS.crimson})`, w * 0.62)}
        </g>
      )}
      {strain > 0.3 && [0, 1, 2].map((k) => {
        const life = 16, t = ((f + k * 6) % life) / life, side = k % 2 ? 1 : -1;
        const x = j.head[0] + side * (16 + 10 * t) * j.s, y = j.head[1] + (4 + 46 * t * t) * j.s;
        return <path key={k} d={`M ${P(x)} ${P(y - 7 * j.s)} q ${P(5 * j.s)} ${P(7 * j.s)} 0 ${P(10 * j.s)} q ${P(-5 * j.s)} ${P(-3 * j.s)} 0 ${P(-10 * j.s)} Z`} fill="#9fd8ff" opacity={(1 - t) * Math.min(1, strain * 1.4)} />;
      })}
      {hand ? hand(j.aF.h) : null}
      {auraK > 0.02 && <Sparks j={j} k={auraK} f={f} />}
      {fury > 0.02 && <FuryMarks j={j} k={fury} f={f} />}
      {dizzy > 0.02 && <DizzyStars j={j} k={dizzy} f={f} />}
      {prop === "crown" && !mystery && <Crown j={j} lost={lost} />}
      {prop === "headband" && !mystery && <Headband j={j} f={f} />}
    </g>
  );
};

// ── chaos looks (user, 2026-12-07) ─────────────────────────────────────────────────────────────────────────────────────
type J = ReturnType<typeof joints>;
// hyper-speed: three fading afterimages behind the racer + flickering speed lines along the direction of travel
const SpeedTrail: React.FC<{ j: J; k: number; trail: [number, number]; f: number; color: string; ghost: (dx: number, dy: number, o: number) => React.ReactNode }> = ({ j, k, trail, f, color, ghost }) => {
  const [tx, ty] = trail, n = [-ty, tx], mid = [(j.hip[0] + j.sh[0]) / 2, (j.hip[1] + j.sh[1]) / 2];
  return (
    <g>
      {[3, 2, 1].map((g) => ghost(-tx * g * 26 * j.s, -ty * g * 26 * j.s, k * [0, 0.34, 0.2, 0.1][g]))}
      {Array.from({ length: 7 }).map((_, i) => {
        const LIFE = 9, age = (f + i * 3) % LIFE, ph = age / LIFE, R = rand(41 + i * 13 + Math.floor((f + i * 3) / LIFE) * 5);
        const off = (R() - 0.5) * 150 * j.s, len = (50 + R() * 70) * j.s, back = (40 + ph * 90) * j.s;
        const x0 = mid[0] + n[0] * off - tx * back, y0 = mid[1] + n[1] * off - ty * back;
        return <line key={i} x1={P(x0)} y1={P(y0)} x2={P(x0 - tx * len)} y2={P(y0 - ty * len)} stroke={color} strokeWidth={P(4 * j.s)} strokeLinecap="round" opacity={P(k * 0.75 * (1 - ph))} />;
      })}
    </g>
  );
};
// rage: a pulsing crimson anger mark beside the head + steam puffs rising off it
const FuryMarks: React.FC<{ j: J; k: number; f: number }> = ({ j, k, f }) => {
  const s = j.s, hx = j.head[0] + 26 * s, hy = j.head[1] - 26 * s, pulse = 1 + 0.22 * Math.abs(Math.sin(f / 3)), a = 9 * s * pulse;
  return (
    <g>
      <g stroke={`rgb(${ACCENTS.crimson})`} strokeWidth={P(5 * s)} strokeLinecap="round" fill="none" opacity={P(Math.min(1, k * 1.3))} style={{ filter: `drop-shadow(0 0 ${P(6 * s)}px ${rgba(ACCENTS.crimson, 0.9)})` }}>
        {[[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([sx, sy], i) => <path key={i} d={`M ${P(hx + sx * a * 0.35)} ${P(hy + sy * a * 1.1)} Q ${P(hx + sx * a * 0.35)} ${P(hy + sy * a * 0.35)} ${P(hx + sx * a * 1.1)} ${P(hy + sy * a * 0.35)}`} />)}
      </g>
      {[0, 1].map((i) => {
        const LIFE = 20, ph = ((f + i * 10) % LIFE) / LIFE, side = i ? 1 : -1;
        return <circle key={`st${i}`} cx={P(j.head[0] + side * (20 + 14 * ph) * s)} cy={P(j.head[1] - (24 + 46 * ph) * s)} r={P((7 + 12 * ph) * s)} fill="#e8e8ee" opacity={P(k * 0.55 * (1 - ph))} />;
      })}
    </g>
  );
};
// calm: one slow, even breathing ring round the head (2.4 s per breath, never faster)
const CalmHalo: React.FC<{ j: J; k: number; f: number }> = ({ j, k, f }) => {
  const b = 0.5 + 0.5 * Math.sin((f / TICK) * CALM_HZ * 2 * Math.PI);
  return <circle cx={P(j.head[0])} cy={P(j.head[1])} r={P((34 + 6 * b) * j.s)} fill="none" stroke="#e6f6ff" strokeWidth={P(3 * j.s)} opacity={P(k * (0.22 + 0.2 * b))} />;
};
// a wipe-out: three stars circling the head
const DizzyStars: React.FC<{ j: J; k: number; f: number }> = ({ j, k, f }) => (
  <g opacity={P(k)}>
    {[0, 1, 2].map((i) => {
      const a = f / 4 + (i * 2 * Math.PI) / 3, x = j.head[0] + Math.cos(a) * 42 * j.s, y = j.head[1] - 34 * j.s + Math.sin(a) * 12 * j.s, R = 11 * j.s;
      const pts = Array.from({ length: 10 }).map((_, q) => { const rr = q % 2 ? R * 0.45 : R, aa = (q * Math.PI) / 5 - Math.PI / 2; return `${P(x + Math.cos(aa) * rr)},${P(y + Math.sin(aa) * rr)}`; }).join(" ");
      return <polygon key={i} points={pts} fill={`rgb(${ACCENTS.gold})`} style={{ filter: `drop-shadow(0 0 ${P(5 * j.s)}px ${rgba(ACCENTS.gold, 0.9)})` }} />;
    })}
  </g>
);
// equipment smashed at a rage fail: `pieces` fly off from (x, y) on arcs, spinning, with splinters / glass shards
export const Shatter: React.FC<{ x: number; y: number; at: number; kind: "wood" | "glass" | "steel"; scale?: number; dir?: number }> = ({ x, y, at, kind, scale = 1, dir = 1 }) => {
  const f = useTick(), a = f - at;
  if (a < 0 || a > 40) return null;
  const q = a / 40, col = kind === "glass" ? "#bfe9ff" : kind === "steel" ? "#c9ced6" : "#c08a52";
  return (
    <g opacity={P(1 - smooth((a - 28) / 12))}>
      {Array.from({ length: 12 }).map((_, i) => {
        const R = rand(900 + i * 31), ang = (-150 + R() * 120) * (Math.PI / 180), v = (120 + R() * 180) * scale, sx = Math.cos(ang) * dir, sy = Math.sin(ang);
        const px = x + sx * v * q, py = y + sy * v * q + 260 * scale * q * q, rot = (R() - 0.5) * 900 * q, L = (8 + R() * 14) * scale;
        return <rect key={i} x={P(px - L / 2)} y={P(py - 2.5 * scale)} width={P(L)} height={P(5 * scale)} rx={1} fill={col} transform={`rotate(${P(rot)} ${P(px)} ${P(py)})`} />;
      })}
    </g>
  );
};

// ── signature props (drawn in the racer's own frame: they follow the head's tilt) ─────────────────────────────────────
export const AURA = "255, 72, 36";
const headFrame = (j: ReturnType<typeof joints>) => {
  const ux = j.head[0] - j.sh[0], uy = j.head[1] - j.sh[1], L = Math.hypot(ux, uy) || 1;
  return { ux: ux / L, uy: uy / L, deg: (Math.atan2(ux / L, -uy / L) * 180) / Math.PI, R: 22 * j.s };
};
// gold crown on EGO / PRIDE; it tumbles off the head when they fail
export const Crown: React.FC<{ j: ReturnType<typeof joints>; lost?: number }> = ({ j, lost = -1 }) => {
  const { ux, uy, deg, R } = headFrame(j);
  let cx = j.head[0] + ux * R * 0.78, cy = j.head[1] + uy * R * 0.78, rot = deg, op = 1;
  if (lost >= 0) {
    const t = lost / TICK; // seconds since the fail: knocked up and away, spinning, then gone
    cx += 120 * t * j.f; cy += -180 * t + 620 * t * t; rot += 260 * t * j.f; op = clamp(1 - (t - 0.55) / 0.35);
    if (op <= 0.01) return null;
  }
  const w = R * 1.5, h = R * 1.05, g = ACCENTS.gold;
  return (
    <g transform={`translate(${P(cx)} ${P(cy)}) rotate(${P(rot)})`} opacity={op} style={{ filter: `drop-shadow(0 0 ${P(8 * j.s)}px ${rgba(g, 0.85)})` }}>
      <path d={`M ${P(-w / 2)} 0 L ${P(-w / 2)} ${P(-h * 0.62)} L ${P(-w / 4)} ${P(-h * 0.25)} L 0 ${P(-h)} L ${P(w / 4)} ${P(-h * 0.25)} L ${P(w / 2)} ${P(-h * 0.62)} L ${P(w / 2)} 0 Z`}
        fill={`rgb(${g})`} stroke="#7a5a00" strokeWidth={P(2.5 * j.s)} strokeLinejoin="round" />
      <rect x={P(-w / 2)} y={P(-h * 0.2)} width={P(w)} height={P(h * 0.2)} fill="#e0b000" />
      {[-w / 2, 0, w / 2].map((x, k) => <circle key={k} cx={P(x)} cy={P(k === 1 ? -h : -h * 0.62)} r={P(3.2 * j.s)} fill="#fff6c8" />)}
      <circle cx={0} cy={P(-h * 0.1)} r={P(3 * j.s)} fill="#EF4444" />
    </g>
  );
};
// headband on DISCIPLINE / GRIT / CONSISTENCY: an off-white band across the forehead, two tails streaming behind
export const Headband: React.FC<{ j: ReturnType<typeof joints>; f: number }> = ({ j, f }) => {
  const { deg, R } = headFrame(j), back = -j.f, wave = Math.sin(f / 3.2) * 5 * j.s;
  return (
    <g transform={`translate(${P(j.head[0])} ${P(j.head[1])}) rotate(${P(deg)})`}>
      <path d={`M ${P(back * R * 0.86)} ${P(-R * 0.3)} q ${P(back * 16 * j.s)} ${P(4 * j.s + wave)} ${P(back * 34 * j.s)} ${P(2 * j.s + wave)} M ${P(back * R * 0.86)} ${P(-R * 0.18)} q ${P(back * 14 * j.s)} ${P(10 * j.s - wave)} ${P(back * 28 * j.s)} ${P(16 * j.s - wave)}`}
        fill="none" stroke={OFF_WHITE} strokeWidth={P(5 * j.s)} strokeLinecap="round" />
      <rect x={P(-R * 1.04)} y={P(-R * 0.46)} width={P(R * 2.08)} height={P(R * 0.4)} rx={P(R * 0.12)} fill={OFF_WHITE} stroke="#20232b" strokeWidth={P(1.5 * j.s)} />
      <rect x={P(-R * 1.04)} y={P(-R * 0.3)} width={P(R * 2.08)} height={P(R * 0.08)} fill="#EF4444" opacity={0.85} />
    </g>
  );
};
// red sparks crackling off an overdriven body
const Sparks: React.FC<{ j: ReturnType<typeof joints>; k: number; f: number }> = ({ j, k, f }) => {
  const pts = [j.head, j.sh, j.aF.e, j.aF.h, j.aB.e, j.aB.h, j.hip, j.lF.k];
  return (
    <g style={{ mixBlendMode: "screen" }}>
      {Array.from({ length: Math.round(6 + 10 * k) }).map((_, i) => {
        const LIFE = 9, age = (f + i * 3.7) % LIFE, ph = age / LIFE, R = rand(i * 19 + Math.floor((f + i * 3.7) / LIFE) * 7 + 3);
        const o = pts[Math.floor(R() * pts.length)], a = R() * Math.PI * 2, d0 = (18 + 10 * R()) * j.s, d1 = d0 + (14 + 26 * ph) * j.s;
        return <line key={i} x1={P(o[0] + Math.cos(a) * d0)} y1={P(o[1] + Math.sin(a) * d0)} x2={P(o[0] + Math.cos(a) * d1)} y2={P(o[1] + Math.sin(a) * d1)}
          stroke={i % 3 ? `rgb(${AURA})` : "#FFD27A"} strokeWidth={P(3 * j.s)} strokeLinecap="round" opacity={k * (1 - ph)} />;
      })}
    </g>
  );
};

// the instant of a fail: a white snap ring + white / crimson sparks bursting from the racer (scene coordinates)
export const Impact: React.FC<{ x: number; y: number; at: number; size?: number }> = ({ x, y, at, size = 1 }) => {
  const f = useTick();
  const t = (f - at) / 14;
  if (t < 0 || t > 1) return null;
  const k = easeOut(t);
  return (
    <g opacity={1 - t}>
      <circle cx={x} cy={y} r={(20 + 110 * k) * size} fill="none" stroke="#fff" strokeWidth={(9 - 6 * t) * size} />
      <circle cx={x} cy={y} r={(10 + 70 * k) * size} fill="#fff" opacity={0.35 * (1 - t) * (1 - t)} />
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2 + 0.3, r0 = (30 + 60 * k) * size, r1 = (54 + 120 * k) * size;
        return <line key={i} x1={x + Math.cos(a) * r0} y1={y + Math.sin(a) * r0} x2={x + Math.cos(a) * r1} y2={y + Math.sin(a) * r1} stroke={i % 2 ? "#fff" : `rgb(${ACCENTS.crimson})`} strokeWidth={5 * size} strokeLinecap="round" />;
      })}
    </g>
  );
};

// warm golden (#FACC15) spotlight on the winner from the finish on (scene coordinates: x = racer, y = their feet)
export const GoldenSpot: React.FC<{ x: number; y: number; at: number; top?: number }> = ({ x, y, at, top = ZONE.B.top }) => {
  const f = useTick();
  if (f < at) return null;
  const k = smooth((f - at) / 18), pulse = 0.9 + 0.1 * Math.sin(f / 9), g = ACCENTS.gold;
  return (
    <g opacity={k * pulse} style={{ mixBlendMode: "screen" }}>
      <defs>
        <linearGradient id="goldCone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={`rgb(${g})`} stopOpacity="0.04" /><stop offset="1" stopColor={`rgb(${g})`} stopOpacity="0.3" /></linearGradient>
        <radialGradient id="goldPool" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor={`rgb(${g})`} stopOpacity="0.5" /><stop offset="1" stopColor={`rgb(${g})`} stopOpacity="0" /></radialGradient>
      </defs>
      <polygon points={`${x - 40},${top} ${x + 40},${top} ${x + 190},${y} ${x - 190},${y}`} fill="url(#goldCone)" />
      <ellipse cx={x} cy={y} rx={230} ry={60} fill="url(#goldPool)" />
    </g>
  );
};

// ── labels (scene coordinates; they live only inside Zone B and the x 120–920 column on screen) ───────────────────────
// name tag: crisp off-white tracked caps on a pill — the racer's muted colour, the accent on the focal racer, neutral when out
export const Tag: React.FC<{ spot: TagSpot; text: string; color: string; focus?: Accent | null; out?: boolean }> = ({ spot, text, color, focus = null, out = false }) => {
  const k = zoneFade(useCam(), { x: spot.x - spot.w / 2, y: spot.y - spot.h / 2, w: spot.w, h: spot.h });
  if (k <= 0.01) return null;
  const ring = focus ? ACCENTS[focus] : out ? OFF_WHITE_RGB : mute(color);
  const fill = focus ? rgba(ACCENTS[focus], 0.24) : out ? "rgba(255,255,255,0.06)" : rgba(mute(color), 0.2);
  return (
    <g opacity={k} style={focus ? { filter: `drop-shadow(0 0 10px ${rgba(ACCENTS[focus], 0.75)})` } : undefined}>
      {/* a solid dark base under the tint: the off-white name stays high-contrast on any floor (Day 365 snow, the golden spot) */}
      <rect x={spot.x - spot.w / 2} y={spot.y - spot.h / 2} width={spot.w} height={spot.h} rx={spot.h / 2} fill="rgba(8,10,16,0.84)" />
      <rect x={spot.x - spot.w / 2} y={spot.y - spot.h / 2} width={spot.w} height={spot.h} rx={spot.h / 2} fill={fill} stroke={rgba(ring, out ? 0.4 : 1)} strokeWidth={focus ? 3 : 2.5} />
      <text x={spot.x + spot.spacing / 2} y={spot.y + spot.size * 0.36} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={spot.size} letterSpacing={spot.spacing} fill={OFF_WHITE}>{text}</text>
    </g>
  );
};

// live counter above a racer (reps / %): crisp off-white, the accent glow on the focal racer, a snappy spring pop on milestones
export const countBox = (x: number, y: number, value: string, size: number): Box => {
  const w = textWidth(value, size);
  return { x: x - w / 2, y: y - size * 0.78, w, h: size * 0.86 };
};
export const Count: React.FC<{ x: number; y: number; value: string; size?: number; focus?: Accent | null; out?: boolean; popAge?: number; hidden?: boolean }> = ({ x, y, value, size = 44, focus = null, out = false, popAge, hidden = false }) => {
  const s = size * (out ? 0.82 : 1);
  const k = hidden ? 0 : zoneFade(useCam(), countBox(x, y, value, s));
  if (k <= 0.01) return null;
  const sc = out ? 1 : popScale(popAge, 0.34);
  return (
    <text x={x} y={y} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={s} fill={OFF_WHITE} opacity={k}
      transform={sc !== 1 ? `translate(${x} ${y - s * 0.35}) scale(${sc}) translate(${-x} ${-(y - s * 0.35)})` : undefined}
      style={{ filter: focus ? `drop-shadow(0 0 10px ${rgba(ACCENTS[focus], 0.95)})` : "drop-shadow(0 2px 4px rgba(0,0,0,0.9))" }}>{value}</text>
  );
};

// tiny 1–3 word speech bubble (pops in, holds ~1.6 s), kept inside Zone B and the column on screen
const BUBBLE = { size: 30, h: 58 } as const;
// `beside` (scene x of the speaker's pill edge on the bubble's side): the box sits level with the pill, 18 px out from it,
// with its tail pointing back at the pill — for a speaker whose pill is too close to the top of Zone B for a bubble above it
export const bubbleBox = (x: number, y: number, text: string, side: 1 | -1, beside?: number): Box => {
  const w = textWidth(text, BUBBLE.size, 0.5) + 36;
  const bx = beside !== undefined ? beside + side * 18 - (side < 0 ? w : 0) : x + side * 30 - (side < 0 ? w : 0);
  return { x: bx, y: y - BUBBLE.h - 24, w, h: BUBBLE.h };
};
// where a bubble anchored at (x, y) is finally drawn: its box nudged (scene units) into Zone B and the x 120–920 column
export const bubbleAt = (cam: CamState, x: number, y: number, text: string, side: 1 | -1, beside?: number): Box => {
  const b = bubbleBox(x, y, text, side, beside);
  const p0 = toScreen(cam, b.x, b.y), p1 = toScreen(cam, b.x + b.w, b.y + b.h);
  const dx = (Math.max(0, COL.left + 6 - p0.x) - Math.max(0, p1.x - (COL.right - 6))) / cam.z;
  const dy = (Math.max(0, ZONE.B.top + 6 - p0.y) - Math.max(0, p1.y - (ZONE.B.bottom - 6))) / cam.z;
  return { x: b.x + dx, y: b.y + dy, w: b.w, h: b.h };
};
// a bubble anchored at (x, y) is clear when its drawn box keeps `gap` screen px from every given box — the name pills exactly
// where they are drawn (after the camera and the column clamp, the speaker's own pill included, each grown for its pop)
// (Codex QA 2026-12-08, re-test of 8d86821: TOO SLOW sat on a neighbour's counter after the clamp)
export const bubbleFree = (cam: CamState, x: number, y: number, text: string, side: 1 | -1, boxes: Box[], gap = 14, beside?: number) => {
  const b = bubbleAt(cam, x, y, text, side, beside), g = gap / cam.z;
  return !boxes.some((k) => k.x < b.x + b.w + g && k.x + k.w > b.x - g && k.y < b.y + b.h + g && k.y + k.h > b.y - g);
};
// the spots a bubble may take, in order of preference: above the speaker's pill on its side, higher, the other side, level
// with the pill beside it (`beside`), then beside the head below the pill (scene px from the default anchor). A layout picks
// ONE spot and ONE continuous hold for the whole bubble — never a different spot, and never hidden, on a single frame.
export type BubbleSpot = { dy: number; side: 1 | -1; beside?: boolean };
export const BUBBLE_SPOTS = (side: 1 | -1): BubbleSpot[] => {
  const up = [0, -20, -40, -60, -80, -100, -120], level = [72, 56, 88, 40, 104], down = [20, 40, 60, 80, 100, 120, 140, 160, 180, 200, 220, 240];
  const o = -side as 1 | -1;
  return [...up.map((dy) => ({ dy, side })), ...up.map((dy) => ({ dy, side: o })), ...level.flatMap((dy) => [{ dy, side, beside: true }, { dy, side: o, beside: true }]),
    ...down.flatMap((dy) => [{ dy, side }, { dy, side: o }])];
};
export const bubbleOn = (f: number, at: number, hold = 48) => f >= at && f <= at + hold + 8;
export const Bubble: React.FC<{ x: number; y: number; text: string; at: number; hold?: number; side?: 1 | -1; vis?: number; beside?: number }> = ({ x, y, text, at, hold = 48, side = 1, vis = 1, beside }) => {
  const f = useTick();
  const cam = useCam();
  if (!bubbleOn(f, at, hold)) return null;
  const s = pop(f - at, { damping: 11, stiffness: 190 });
  const out = (f > at + hold ? 1 - (f - at - hold) / 8 : 1) * vis;
  if (out <= 0.01) return null;
  // nudged (in scene units) so its screen box stays inside Zone B and the column
  const b = bubbleAt(cam, x, y, text, side, beside), bx = b.x, by = b.y, tx = clamp(x + side * 30, bx + 24, bx + b.w - 24);
  // a beside bubble pops from (and points its tail back at) the pill edge, level with its own middle
  const ex = side > 0 ? bx : bx + b.w, my = by + b.h / 2, ox = beside !== undefined ? beside : x, oy = beside !== undefined ? my : y;
  return (
    <g opacity={clamp(out)} transform={`translate(${ox} ${oy}) scale(${0.6 + 0.4 * s}) translate(${-ox} ${-oy})`}>
      {beside !== undefined
        ? <path d={`M ${ex + side * 2} ${my - 12} L ${beside + side * 3} ${my + 4} L ${ex + side * 2} ${my + 12} Z`} fill={OFF_WHITE} stroke="#111" strokeWidth={3} strokeLinejoin="round" />
        : <path d={`M ${tx - 14} ${by + b.h - 2} L ${x + side * 8} ${y - 4} L ${tx + 14} ${by + b.h - 2} Z`} fill={OFF_WHITE} stroke="#111" strokeWidth={3} strokeLinejoin="round" />}
      <rect x={bx} y={by} width={b.w} height={b.h} rx={18} fill={OFF_WHITE} stroke="#111" strokeWidth={3} />
      {beside !== undefined
        ? <rect x={side > 0 ? ex + 1 : ex - 5} y={my - 10} width={4} height={20} fill={OFF_WHITE} />
        : <rect x={tx - 12} y={by + b.h - 5} width={24} height={4} fill={OFF_WHITE} />}
      <text x={bx + b.w / 2} y={by + b.h / 2 + BUBBLE.size * 0.36} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={BUBBLE.size} fill="#111">{text}</text>
    </g>
  );
};
// counters never touch a bubble or each other: bubbles win, then the focal racer, then by priority (hidden while they'd collide)
export const hiddenCounts = (counts: { i: number; box: Box; prio: number }[], blockers: Box[]) => {
  const keep: Box[] = [...blockers], hidden = new Set<number>();
  for (const c of [...counts].sort((a, b) => b.prio - a.prio)) {
    if (keep.some((k) => tooClose(k, c.box, PAD))) hidden.add(c.i);
    else keep.push(c.box);
  }
  return hidden;
};

// ── effects ──────────────────────────────────────────────────────────────────────────────────────────────────────────
// smoke / dust puff after a crash or a burnout
export const Smoke: React.FC<{ x: number; y: number; at: number; seed?: number; n?: number; life?: number; scale?: number }> = ({ x, y, at, seed = 3, n = 9, life = 42, scale = 1 }) => {
  const f = useTick();
  const t = (f - at) / life;
  if (t < 0 || t > 1) return null;
  const R = rand(seed + 11);
  return (
    <g style={{ filter: "blur(3px)" }}>
      {Array.from({ length: n }).map((_, i) => {
        const a = -Math.PI * (0.1 + R() * 0.8), v = (50 + R() * 110) * scale, r0 = (14 + R() * 18) * scale;
        const px = x + Math.cos(a) * v * smooth(t) * (R() > 0.5 ? 1 : -1), py = y - 20 * scale + Math.sin(a) * v * smooth(t) * 0.7 - 40 * t * scale;
        return <circle key={i} cx={px} cy={py} r={r0 * (0.6 + 1.6 * t)} fill={i % 3 ? "#7d7f86" : "#a3a6ad"} opacity={0.55 * (1 - t)} />;
      })}
    </g>
  );
};

// embers + heat glow while a racer is "burning" (obsession), cooling to smoke when they burn out
export const Embers: React.FC<{ x: number; y: number; k: number; seed?: number }> = ({ x, y, k, seed = 9 }) => {
  const f = useTick();
  if (k <= 0.02) return null;
  return (
    <g>
      <ellipse cx={x} cy={y} rx={70} ry={110} fill="rgba(255,120,40,0.16)" opacity={k * (0.7 + 0.3 * Math.sin(f / 3))} />
      {Array.from({ length: 12 }).map((_, i) => {
        const LIFE = 20, age = (f + i * 7) % LIFE, ph = age / LIFE, R = rand(seed * 31 + i * 13 + Math.floor((f + i * 7) / LIFE) * 3);
        const px = x + (R() - 0.5) * 90 + Math.sin(ph * 6 + i) * 8, py = y + 60 - ph * (120 + R() * 80);
        return <circle key={i} cx={px} cy={py} r={(2 + R() * 3) * (1 - ph * 0.6)} fill={i % 2 ? "#FFB347" : "#FF6A2B"} opacity={k * (1 - ph)} />;
      })}
    </g>
  );
};

// small speed / effort particles (climbers, reps): streaks streaming away from a point
export const Streaks: React.FC<{ x: number; y: number; color: string; k: number; dir?: number; seed?: number }> = ({ x, y, color, k, dir = 1, seed = 5 }) => {
  const f = useTick();
  if (k <= 0.02) return null;
  return (
    <g>
      {Array.from({ length: 8 }).map((_, i) => {
        const LIFE = 14, age = (f + i * 2) % LIFE, ph = age / LIFE, R = rand(seed * 17 + i * 5 + Math.floor((f + i * 2) / LIFE) * 7);
        const ox = (R() - 0.5) * 60, len = 18 + R() * 30;
        return <line key={i} x1={x + ox} y1={y + dir * ph * 70} x2={x + ox} y2={y + dir * (ph * 70 + len)} stroke={rgba(color, 0.8)} strokeWidth={3} strokeLinecap="round" opacity={k * (1 - ph)} />;
      })}
    </g>
  );
};

// ── weather (screen layer, inside the safe window) ───────────────────────────────────────────────────────────────────
export const WeatherLayer: React.FC<{ kind: Weather; k?: number }> = ({ kind, k = 1 }) => {
  const f = useTick();
  if (k <= 0.02 || kind === "clear") return null;
  const W = 1080, H = SAFE.bottom - SAFE.top;
  if (kind === "snow")
    return (
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ position: "absolute", left: 0, top: SAFE.top, opacity: k }}>
        {Array.from({ length: 70 }).map((_, i) => {
          const R = rand(400 + i * 7), sp = 1.2 + R() * 2.2, x0 = R() * W, y = ((R() * H + f * sp) % (H + 20)) - 10;
          return <circle key={i} cx={x0 + Math.sin(f / 24 + i) * 16} cy={y} r={2 + R() * 3.5} fill="#fff" opacity={0.75} />;
        })}
        {Array.from({ length: 16 }).map((_, i) => {
          const R = rand(700 + i * 13), sp = 1.4 + R() * 1.6, x0 = R() * W, y = H - ((R() * H + f * sp) % (H + 20));
          return <circle key={`e${i}`} cx={x0 + Math.sin(f / 15 + i) * 22} cy={y} r={2 + R() * 2.5} fill={i % 2 ? "#FFB347" : "#FF7A2B"} opacity={0.55 + 0.35 * Math.sin(f / 4 + i)} />;
        })}
      </svg>
    );
  if (kind === "dawn")
    return <div style={{ position: "absolute", left: 0, top: SAFE.top, width: W, height: H, opacity: 0.55 * k,
      background: "radial-gradient(ellipse at 50% 18%, rgba(255,190,120,0.55) 0%, rgba(255,140,90,0.18) 35%, rgba(0,0,0,0) 65%)" }} />;
  // rain / storm
  const flash = kind === "storm" && f % 150 > 136 ? (f % 150 < 140 ? 0.55 : 0.18) : 0;
  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ position: "absolute", left: 0, top: SAFE.top, opacity: k }}>
        {Array.from({ length: 90 }).map((_, i) => {
          const R = rand(900 + i * 11), sp = 26 + R() * 18, x0 = R() * (W + 200), y = ((R() * H + f * sp) % (H + 120)) - 60;
          return <line key={i} x1={x0 - y * 0.25} y1={y} x2={x0 - y * 0.25 - 9} y2={y + 34} stroke="#9fb3c8" strokeWidth={2} opacity={0.55} />;
        })}
      </svg>
      {flash > 0 && <div style={{ position: "absolute", left: 0, top: SAFE.top, width: W, height: H, background: `rgba(220,230,255,${flash * k})` }} />}
    </>
  );
};

// subtle film grain (3.5 %): fresh noise every frame, 2 px grain, over the whole picture (HUD included)
export const GRAIN = 0.035;
export const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <svg viewBox="0 0 540 960" width={1080} height={1920} preserveAspectRatio="none" style={{ position: "absolute", left: 0, top: 0, opacity: GRAIN, pointerEvents: "none" }}>
      <filter id="raceGrain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.92" numOctaves={1} seed={frame % 97} stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width={540} height={960} filter="url(#raceGrain)" />
    </svg>
  );
};

// ── HUD (screen layer: never moved by the camera) ────────────────────────────────────────────────────────────────────
// high-contrast bold sans: white / crisp off-white with a subtle dark stroke + drop shadow; words set with a 0.28 em gap
const SHADOW = "0 0 22px rgba(0,0,0,0.85), 0 3px 10px rgba(0,0,0,0.95)";
const STROKE = { WebkitTextStroke: "1.5px rgba(0,0,0,0.55)", paintOrder: "stroke fill" } as const;
export const Words: React.FC<{ line: string }> = ({ line }) => (
  <div style={{ display: "flex", justifyContent: "center", gap: `${WORD_GAP}em`, whiteSpace: "nowrap" }}>
    {line.split(" ").map((w, i) => <span key={i}>{w}</span>)}
  </div>
);
const textBlock = (top: number, size: number): React.CSSProperties => ({
  position: "absolute", left: COL.left, width: COL.width, top, textAlign: "center", fontFamily: sans, fontWeight: 800, fontSize: size, lineHeight: LINE,
});

// Zone A — the bet header, on screen at frame 0 (no fade): the live counter line (pops on milestones) over the one-line bet
export const Header: React.FC<{ live?: string; bet: string; hide?: number; livePop?: number }> = ({ live, bet, hide = 0, livePop }) => {
  const L = headerLayout(live, bet, measure);
  const sc = popScale(livePop, 0.16);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - hide }}>
      {L.live && (
        <div style={{ ...textBlock(L.liveTop, L.live.size), color: "#FFFFFF", textShadow: SHADOW, ...STROKE, transform: `scale(${sc})`, transformOrigin: "50% 55%" }}>
          {L.live.lines.map((l, i) => <Words key={i} line={l} />)}
        </div>
      )}
      <div style={{ ...textBlock(L.betTop, L.bet.size), color: OFF_WHITE, textShadow: SHADOW, ...STROKE }}>
        {L.bet.lines.map((l, i) => <Words key={i} line={l} />)}
      </div>
    </div>
  );
};

// Zone C — the 2–3 word fail callout, crimson like the failing racer's rim, with a snappy spring pop
export const Callout: React.FC<{ text: string; at: number; hold?: number }> = ({ text, at, hold = 34 }) => {
  const f = useTick();
  if (f < at || f > at + hold + 6) return null;
  const s = pop(f - at, { damping: 9, stiffness: 260, mass: 0.7 });
  const out = f > at + hold ? 1 - (f - at - hold) / 6 : 1;
  const c = calloutLayout(text, measure), red = ACCENTS.crimson;
  return (
    <div style={{ ...textBlock(c.top, c.size), color: `rgb(${red})`, opacity: clamp(out) * Math.min(1, s * 1.6), transform: `scale(${0.45 + 0.55 * s}) rotate(${(1 - Math.min(1, s)) * -4}deg)`,
      textShadow: `0 0 24px ${rgba(red, 0.55)}, ${SHADOW}`, WebkitTextStroke: "2px rgba(0,0,0,0.6)", paintOrder: "stroke fill" }}>
      {c.lines.map((l, i) => <Words key={i} line={l} />)}
    </div>
  );
};

// Zone C — time-jump card ("30 DAYS LATER"): a flash over the picture, then a dark card across the caption zone for ~1 s
export const JumpCard: React.FC<{ text: string; at: number; hold?: number }> = ({ text, at, hold = 30 }) => {
  const f = useTick();
  const t = f - at;
  if (t < 0 || t > hold + 8) return null;
  const inK = smooth(t / 5), out = t > hold ? 1 - (t - hold) / 8 : 1, flash = t < 4 ? 1 - t / 4 : 0, s = pop(t);
  const c = jumpLayout(text, measure);
  return (
    <>
      {flash > 0 && <div style={{ position: "absolute", left: 0, top: SAFE.top, width: 1080, height: SAFE.bottom - SAFE.top, background: `rgba(255,255,255,${0.45 * flash})` }} />}
      <div style={{ position: "absolute", left: COL.left, width: COL.width, top: JUMP_BAND.top, height: JUMP_BAND.height, borderRadius: 26, background: "rgba(8,9,12,0.8)", opacity: clamp(out),
        border: `2px solid ${rgba(OFF_WHITE_RGB, 0.7)}`, transform: `scaleX(${inK})`, boxSizing: "border-box" }} />
      <div style={{ ...textBlock(c.top, c.size), color: OFF_WHITE, opacity: clamp(out) * inK, transform: `scale(${0.55 + 0.45 * s})`, textShadow: SHADOW, ...STROKE }}>
        {c.lines.map((l, i) => <Words key={i} line={l} />)}
      </div>
    </>
  );
};

// Zone A — the one-line debate / comment prompt: replaces the bet header and holds to the very last frame (no brand card)
export const EndPrompt: React.FC<{ text: string; at: number }> = ({ text, at }) => {
  const f = useTick();
  if (f < at) return null;
  const s = pop(f - at, { damping: 13, stiffness: 340, mass: 0.6 }); // on screen ≤ 1 s: it has to land at once
  // one clean line: the largest size (78 → 56 px) at which the whole prompt fits the 800 px column
  const c = promptLayout(text, measure);
  return (
    <div style={{ ...textBlock(c.top, c.size), whiteSpace: "nowrap", color: "#FFFFFF", opacity: Math.min(1, s * 1.3), transform: `scale(${0.85 + 0.15 * Math.min(1, s)})`, textShadow: SHADOW, ...STROKE }}>
      {c.lines.map((l, i) => <Words key={i} line={l} />)}
    </div>
  );
};

// Zone C — the 2–3 word punchline stamp over the final 0.6 s (v3, user 2026-12-07): gold on a dark plate, slammed in like a
// rubber stamp (scale 1.6 → 1, a small tilt) on the frame the winner's 0.4 s celebration ends, held to the last frame
export const Stamp: React.FC<{ text: string; at: number }> = ({ text, at }) => {
  const f = useTick();
  if (f < at) return null;
  const s = pop(f - at, { damping: 12, stiffness: 420, mass: 0.6 }), g = ACCENTS.gold;
  const c = stampLayout(text, measure), b = c.box;
  return (
    <div style={{ position: "absolute", inset: 0, transform: `scale(${1.6 - 0.6 * Math.min(1, s)}) rotate(-4deg)`, transformOrigin: `${COL.mid}px ${b.y + b.h / 2}px`, opacity: Math.min(1, s * 2) }}>
      <div style={{ position: "absolute", left: b.x - 30, top: b.y - 14, width: b.w + 60, height: b.h + 28, borderRadius: 18, background: "rgba(8,9,12,0.86)",
        border: `4px solid rgb(${g})`, boxShadow: `0 0 28px ${rgba(g, 0.6)}`, boxSizing: "border-box" }} />
      <div style={{ ...textBlock(c.top, c.size), color: `rgb(${g})`, textShadow: `0 0 22px ${rgba(g, 0.55)}, ${SHADOW}`, ...STROKE }}>
        {c.lines.map((l, i) => <Words key={i} line={l} />)}
      </div>
    </div>
  );
};

// the winner's celebration burst (v3): gold rays + confetti centred on the winning stickman (scene coordinates), from the finish
export const WinBurst: React.FC<{ x: number; y: number; at: number; size?: number }> = ({ x, y, at, size = 1 }) => {
  const f = useTick(), t = f - at;
  if (t < 0) return null;
  const k = easeOut(t / 18), fade = 1 - clamp((t - 24) / 18), g = ACCENTS.gold;
  return (
    <g style={{ mixBlendMode: "screen" }}>
      <circle cx={x} cy={y} r={(50 + 190 * k) * size} fill="none" stroke={rgba(g, 0.85)} strokeWidth={6 * size} opacity={1 - clamp(t / 26)} />
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i / 12) * Math.PI * 2, r0 = (40 + 80 * k) * size, r1 = (90 + 170 * k) * size;
        return <line key={i} x1={x + Math.cos(a) * r0} y1={y + Math.sin(a) * r0} x2={x + Math.cos(a) * r1} y2={y + Math.sin(a) * r1} stroke={i % 2 ? "#fff" : `rgb(${g})`} strokeWidth={6 * size} strokeLinecap="round" opacity={fade} />;
      })}
      {Array.from({ length: 18 }).map((_, i) => {
        const R = rand(i * 31 + 5), a = R() * Math.PI * 2, v = (6 + 7 * R()) * size, tt = Math.min(t, 40);
        return <rect key={`c${i}`} x={x + Math.cos(a) * v * tt} y={y + Math.sin(a) * v * tt + 0.12 * tt * tt} width={10 * size} height={6 * size}
          fill={["#FACC15", "#38BDF8", "#FFFFFF", "#EF4444"][i % 4]} transform={`rotate(${(f * 9 + i * 40) % 360} ${x + Math.cos(a) * v * tt} ${y + Math.sin(a) * v * tt + 0.12 * tt * tt})`} opacity={clamp(1 - t / 48)} />;
      })}
    </g>
  );
};

// v3 (user, 2026-12-07): no stickman may overlap the header — a racer whose top edge would land above y 430 on screen fades out
// (1 at y ≥ 430, 0 by y 380), so a climber above the camera's subject or a miner left behind in a shaft never sits under the HUD
export const aboveHud = (c: CamState, topY: number) => clamp((toScreen(c, 0, topY).y - (ZONE.B.top - 50)) / 50);
void HUD;

// impact shake (user, 2026-12-04: 3–5 px) on every impact — fails, drops, engulfs, time-jump bass drops: a 4 px (x) / 3 px (y)
// jolt (≈ 5 px at its peak), decaying over 12 ticks
export const SHAKE = { x: 4, y: 3, decay: 12 } as const;
export const shakeAt = (impacts: number[], f: number) => {
  let k = 0;
  for (const t0 of impacts) { const t = f - t0; if (t >= 0 && t < SHAKE.decay) k = Math.max(k, Math.pow(1 - t / SHAKE.decay, 1.6)); }
  return { x: Math.sin(f * 2.7 + 1.1) * SHAKE.x * k, y: Math.cos(f * 3.1) * SHAKE.y * k };
};

// ── Creative Director labels (user, 2026-12-04) ──────────────────────────────────────────────────────────────────────
// Moving races: the colour-coded name pill rides directly above the racer's head ("EGO 62%"), its live counter inside;
// `lift` (from zones.stackPills, eased over neighbouring ticks) stacks it above a neighbour's pill instead of touching it,
// and a pointer runs down to the head. On screen it is nudged into the x 120–920 column and fades out beyond Zone B.
// A racer who is out keeps a struck-through pill for 1 s, which then clears away (`pillGone`) and returns, dimmed, for the
// final question.
// the visible share of a body spanning scene x l…r on the 1080 px frame (0 fully off, 1 fully on, a 40 px ramp at each edge)
export const bodyInFrame = (cam: CamState, [l, r]: [number, number]) => clamp(toScreen(cam, r, 0).x / 40) * clamp((1080 - toScreen(cam, l, 0).x) / 40);
// how far (scene px) a pill riding over a head at scene y `headTop` slides down so it stays inside Zone B on screen — at most
// `cap` screen px: in a push-in the pill rests against the top of Zone B instead of fading out against it (Codex QA
// 2026-12-08, re-test of 42d814b: SPEED's pill blinked at 1.42–1.60 s while the climbing hands bobbed it across the line);
// a racer far above the frame keeps its pill above it too (it then fades as before). Apply BEFORE stacking (stackPills).
export const pillDropY = (c: CamState, headTop: number, cap = 80) =>
  Math.min(cap, Math.max(0, ZONE.B.top + 4 - toScreen(c, 0, headTop - PILL.above - PILL_H).y)) / c.z;
// how fully a body whose drawn silhouette spans scene x l…r sits inside the x 100–880 column on screen: 1 inside (12 px of
// stroke + anti-aliasing allowed), 0 once it reaches 28 px past an edge — a racer's HUD (and the ??? itself) only shows while it fits,
// so a body clipped by the frame edge never carries a counter (Codex QA 2026-12-08, re-test of 42d814b, 5.52–5.87 s)
export const colFit = (c: CamState, l: number, r: number) =>
  clamp(1 - Math.max(COL.left - 12 - toScreen(c, l, 0).x, toScreen(c, r, 0).x - (COL.right + 12), 0) / 16);
// the box a head pill is drawn in (scene units: after the column clamp), grown by its 22 % milestone pop — what a bubble must clear
export const pillBox = (cam: CamState, x: number, headTop: number, lift: number, w: number): Box => {
  const y = headTop - PILL.above - PILL_H - lift, cx = x + pillShift(cam, x, w), gw = w * 1.22, gh = PILL_H * 1.22;
  return { x: cx - gw / 2, y: y + PILL_H / 2 - gh / 2, w: gw, h: gh };
};
export const HeadPill: React.FC<{ x: number; headTop: number; feetY: number; lift?: number; name: string; value?: string; color: string;
  focus?: Accent | null; out?: boolean; popAge?: number; gone?: number; body?: [number, number]; fit?: number; tip?: number; vis?: number; shift?: number; leader?: boolean;
  below?: boolean; belowGap?: number }> = ({ x, headTop, feetY, lift = 0, name, value = "", color, focus = null, out = false, popAge, gone = 0, body, fit, tip, vis, shift = 0, leader = true, below = false, belowGap = 6 }) => {
  const cam = useCam();
  const w = pillWidth(name, value, measure), h = PILL_H;
  // `below`: the pill sits `belowGap` px under the feet instead (escape's floor runner, right under the catwalk), its pin at the feet
  const y = below ? feetY + belowGap : headTop - PILL.above - h - lift;
  // `shift`: a layout's own sideways track for this pill (scene px, after the column clamp; smart-vs-hard, Codex QA Dec 9)
  const dx = pillShift(cam, x, w) + shift;
  // a racer the camera has left fully off frame takes its pill + leader line with it (Codex QA 2026-12-08); both fade back
  // together as the body re-enters — measured on the real drawn body (`body` = scene l / r incl. limbs) before the column
  // clamp, so a clamped pill can never point at a racer that is off screen (re-test of 8d86821, 0.80 s)
  const inFrame = fit ?? bodyInFrame(cam, body ?? [x - BODY_HALF, x + BODY_HALF]);
  // `vis`: a layout that plans its pills over time (Rope's hudLine) passes the final opacity, which replaces this frame's own
  const k = vis ?? zoneFade(cam, { x: x - w / 2 + dx, y, w, h }) * (1 - gone) * inFrame;
  if (k <= 0.01) return null;
  const cx = x + dx, sc = out ? 1 : popScale(popAge, 0.22);
  const ring = focus ? ACCENTS[focus] : out ? OFF_WHITE_RGB : mute(color);
  const nameW = measure(name, PILL.size, PILL.size * PILL.track), left = cx - w / 2 + PILL.padX;
  // `tip`: the racer's real highest point when the pill rides a dropped `headTop` (pillDropY) — the leader still ends at it
  const tipY = below ? feetY + 6 : (tip ?? headTop) - 6, edgeY = below ? y : y + h;
  return (
    <g opacity={k * (out ? 0.7 : 1)} transform={sc !== 1 ? `translate(${cx} ${y + h / 2}) scale(${sc}) translate(${-cx} ${-(y + h / 2)})` : undefined}
      style={focus ? { filter: `drop-shadow(0 0 10px ${rgba(ACCENTS[focus], 0.75)})` } : undefined}>
      {/* v3: a thin leader line from the dark pill down to 6 px above the racer's highest point (never across the body) */}
      {leader && <line x1={P(cx)} y1={P(edgeY)} x2={P(x)} y2={P(tipY - 4)} stroke={`rgb(${ring})`} strokeWidth={3} strokeLinecap="round" opacity={0.85} />}
      {leader && <circle cx={P(x)} cy={P(tipY - 4)} r={4} fill={`rgb(${ring})`} opacity={0.9} />}
      <rect x={P(cx - w / 2)} y={P(y)} width={P(w)} height={P(h)} rx={h / 2} fill="rgba(6,8,12,0.94)" />
      <rect x={P(cx - w / 2)} y={P(y)} width={P(w)} height={P(h)} rx={h / 2} fill={focus ? rgba(ACCENTS[focus], 0.2) : out ? "rgba(255,255,255,0.04)" : rgba(color, 0.16)}
        stroke={rgba(ring, out ? 0.45 : 1)} strokeWidth={focus ? 3 : 2.5} />
      <text x={P(left)} y={P(y + h / 2 + PILL.size * 0.36)} fontFamily={sans} fontWeight={800} fontSize={PILL.size} letterSpacing={PILL.size * PILL.track} fill={OFF_WHITE}
        textDecoration={out ? "line-through" : undefined}>{name}</text>
      {value && <text x={P(left + nameW + WORD_GAP * PILL.size)} y={P(y + h / 2 + PILL.value * 0.36)} fontFamily={sans} fontWeight={800} fontSize={PILL.value}
        fill={OFF_WHITE}>{value}</text>}
    </g>
  );
};

// Stationary challenges: the Zone A scoreboard — the bold bet as its title over the live hub (KG / DAY) and one cell per racer
// in lane order: name over its live counter. The focal racer's cell wears the beat's accent; a racer who is out is struck
// through with its counter frozen in crimson.
export type BoardCell = { name: string; value: string; color: string; focus?: Accent | null; out?: boolean; popAge?: number; win?: boolean };
export const Scoreboard: React.FC<{ bet: string; hub: { label: string; value: string; popAge?: number }; cells: BoardCell[]; hide?: number }> = ({ bet, hub, cells, hide = 0 }) => {
  const L = boardLayout(bet, cells.map((c) => c.name), measure);
  if (hide >= 0.99) return null;
  const abs = (b: Box): React.CSSProperties => ({ position: "absolute", left: b.x, top: b.y, width: b.w, height: b.h, boxSizing: "border-box" });
  const value = (v: string, color: string, popAge?: number): React.CSSProperties => ({ position: "absolute", left: 0, right: 0, top: 46, textAlign: "center", fontFamily: sans,
    fontWeight: 800, fontSize: BOARD.value, lineHeight: 1, color, textShadow: SHADOW, transform: `scale(${popScale(popAge, 0.3)})`, transformOrigin: "50% 60%" });
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - hide }}>
      <div style={{ ...abs(L.box), borderRadius: 28, background: "rgba(8,10,16,0.62)", border: `2px solid ${rgba(OFF_WHITE_RGB, 0.22)}` }} />
      <div style={{ ...textBlock(L.titleBox.y, L.title.size), color: "#FFFFFF", textShadow: SHADOW, ...STROKE }}>
        {L.title.lines.map((l, i) => <Words key={i} line={l} />)}
      </div>
      <div style={{ ...abs(L.hub), borderRadius: 18, background: "rgba(255,255,255,0.08)", border: `2px solid ${rgba(OFF_WHITE_RGB, 0.5)}` }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 12, textAlign: "center", fontFamily: sans, fontWeight: 800, fontSize: 20, letterSpacing: "0.12em", color: OFF_WHITE }}>{hub.label}</div>
        {/* the hub value always keeps 12 px inside its own tile, popped or not (Codex QA, Dec 9: a long leader name touched the edges) */}
        <div style={{ ...value(hub.value, "#FFFFFF", hub.popAge), fontSize: Math.min(BOARD.value, (BOARD.value * (L.hub.w - 24)) / (measure(hub.value, BOARD.value) * popScale(hub.popAge, 0.3))) }}>{hub.value}</div>
      </div>
      {cells.map((c, i) => {
        const b = L.cells[i], ring = c.focus ? ACCENTS[c.focus] : c.out ? OFF_WHITE_RGB : c.color;
        return (
          <div key={i} style={{ ...abs(b), borderRadius: 18, overflow: "hidden", opacity: c.out && !c.focus ? 0.62 : 1,
            background: c.focus ? rgba(ACCENTS[c.focus], 0.2) : rgba(mute(c.color), 0.16), border: `${c.focus ? 3 : 2}px solid ${rgba(ring, c.out ? 0.4 : 0.95)}`,
            boxShadow: c.focus ? `0 0 18px ${rgba(ACCENTS[c.focus], 0.7)}` : undefined }}>
            <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 6, background: `rgb(${c.out ? mute(c.color, 0.7) : c.color})` }} />
            <div style={{ position: "absolute", left: 0, right: 0, top: 14, textAlign: "center", fontFamily: sans, fontWeight: 800, fontSize: b.size, letterSpacing: `${BOARD.track}em`,
              color: OFF_WHITE, whiteSpace: "nowrap", textDecoration: c.out ? "line-through" : undefined }}>{c.name}</div>
            <div style={value(c.value, c.out ? `rgb(${ACCENTS.crimson})` : c.win ? `rgb(${ACCENTS.gold})` : "#FFFFFF", c.out ? undefined : c.popAge)}>{c.value}</div>
          </div>
        );
      })}
    </div>
  );
};

// a fallen racer's pill: struck through for 1 s, then cleared away; back (dimmed) 0.3 s after the finish for the final question
export const pillGone = (out: number | undefined, finish: number, t: number) =>
  out === undefined || t < out ? 0 : clamp((t - out - 1.0) / 0.4) * (1 - clamp((t - finish - 0.3) / 0.4));
// pill stacking eased over ± 9 ticks (sampled every 3), so a pill that has to make room glides up and back down
// `cam`: stack the pills where HeadPill draws them — after the column clamp (pillShift) — so a pill pushed in from the
// frame edge can never land on its neighbour (2026-12-04)
export const pillLifts = (pills: (t: number) => PillIn[], f: number, cam?: CamState, half = 9, step = 3) => {
  const placed = (t: number) => pills(t).map((p) => (cam ? { ...p, x: p.x + pillShift(cam, p.x, p.w) } : p));
  let acc: number[] | null = null, n = 0;
  for (let d = -half; d <= half; d += step) {
    const l = stackPills(placed(Math.max(0, f + d))), wgt = half + step - Math.abs(d);
    acc = acc ? acc.map((a, i) => a + l[i] * wgt) : l.map((v) => v * wgt);
    n += wgt;
  }
  // never below the stacking this very tick needs, so two pills never touch while the easing catches up
  const now = stackPills(placed(f));
  return (acc ?? []).map((a, i) => Math.max(a / n, now[i]));
};
