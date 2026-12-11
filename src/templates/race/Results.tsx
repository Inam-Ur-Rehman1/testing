import React from "react";
import { walk, type Pose } from "../viral/rig";
import { Bubble, CamContext, Racer, useTick } from "./fx";
import { STAGE_MID, TICK, clamp, fr, lerp, smooth, type RaceSpec } from "./spec";
import type { LayoutKit, Sfx } from "./kit";

// street-montage (owner rule Dec 9 2026: strict 1-to-1 adaptation of a supplied reference — "Results come from discipline, not
// luck", 3bj8Bg38Orw, 31.88 s; Gemini 10:16 AM Dec 11 script approval, Codex 9:02 / 10:32 AM handoff; original CoachFlow art and
// wording). One fixed 1× camera per shot, hard cuts exactly where the reference cuts:
//   0.00–12.50  night street: the red sports car is already rolling in under a RED signal at frame 0 (Gemini hook guard), it
//               stops; the child points at it, the father calls it luck; they walk off left, the signal turns green, the car
//               pulls away right.
//   12.50       hard cut to the 05:00 alarm, then the montage in the reference order (wake → push-ups → bike in rain → study →
//               jog in rain → sticky-note plan → boxes → pull-ups → exhausted at the desk → slumped in the rain → stands back
//               up → work → handshake → green chart → team → garage → savings jar → keys → gets into the car).
//   30.50–31.90 the same intersection, now GREEN: the hero drives the red car out through the light. No moral / end card.
// Hero contrast (project rule): the hero is bright off-white with a warm gold rim in every shot; the pressure beats (rain,
// night, fatigue) are cold blue and dark, and the slump dims him to slate until he stands back up.
export const CUT = 12.5, END = 31.9, FINAL = 30.5;
export const SHOTS = [
  ["alarm", 12.5], ["wake", 13.4], ["pushups", 14.3], ["bike", 15.3], ["study", 16.4], ["jog", 17.3], ["plan", 18.2], ["boxes", 19.1],
  ["pullup", 20.0], ["tired", 20.9], ["slump", 21.8], ["rise", 23.0], ["work", 24.2], ["deal", 25.0], ["chart", 25.8], ["team", 26.6],
  ["garage", 27.4], ["jar", 28.2], ["keys", 29.0], ["enter", 29.7], ["final", FINAL],
] as const;
export type ShotName = (typeof SHOTS)[number][0] | "street";
export const shotAt = (t: number): { name: ShotName; t0: number; t1: number } => {
  if (t < CUT) return { name: "street", t0: 0, t1: CUT };
  for (let i = SHOTS.length - 1; i >= 0; i--) if (t >= SHOTS[i][1]) return { name: SHOTS[i][0], t0: SHOTS[i][1], t1: i + 1 < SHOTS.length ? SHOTS[i + 1][1] : END };
  return { name: "alarm", t0: CUT, t1: SHOTS[1][1] };
};
export const SIGNAL = { x: 720, y: 600, w: 76, h: 210 } as const; // housing, street units (on screen ×STREET_Z: x ≈ 771–870)
// the street is drawn 1.3× about (540, 1120) so the car, the pair and the signal read at phone size
export const STREET_Z = 1.3, STREET_O = [540, 1120] as const;
// Codex QA of 87d718a (item 2): the reference pushes in on the departing car / driver over ~10.0–12.3 s and cuts to 05:00 from that
// close view, so the street view tracks the driver's window from 9.8 s (z 1.3 → 2.0) and the car stays in shot on the last frame
export const PUSH_AT = 9.8, PUSH_Z = 2.0;
export const streetView = (t: number) => {
  const k = t < CUT ? smooth((t - PUSH_AT) / 1.4) : 0;
  const cx = lerp(STREET_O[0], carFront(t) - 230, k), cy = lerp(STREET_O[1], ROAD - 170, k);
  return { z: lerp(STREET_Z, PUSH_Z, k), cx, cy, Y0: lerp(STREET_O[1], 1000, k) };
};
const StreetZoom: React.FC<{ t?: number; children: React.ReactNode }> = ({ t = 0, children }) => {
  const v = streetView(t);
  // the bubbles clamp their box to the x 100–880 column through the camera context, so it describes this exact transform
  const cam = { x: v.cx, y: v.cy - (v.Y0 - STAGE_MID) / v.z, z: v.z, sx: 0, sy: 0 };
  return (
    <CamContext.Provider value={cam}>
      <g transform={`translate(${540 - v.cx * v.z} ${v.Y0 - v.cy * v.z}) scale(${v.z})`}>{children}</g>
    </CamContext.Provider>
  );
};
export const GREEN_AT = 9.4;
export const signalGreen = (t: number) => t >= FINAL || (t >= GREEN_AT && t < CUT);
// the car's front-bumper x on the street (it is CAR_L long): already in frame at 0, stops at the line, pulls away at 9.8 s
export const CAR_L = 560, STOP_X = 700, ROAD = 1340, ENTER_FRONT = STOP_X - 60;
export const carFront = (t: number) => {
  if (t >= FINAL) { const u = t - FINAL; return ENTER_FRONT + 120 * u + 260 * u * u; } // hero drives out from where he got in (Codex item 4)
  if (t < 1.4) { const u = t / 1.4; return lerp(440, STOP_X, 1 - (1 - u) * (1 - u)); } // decelerates to the stop line
  if (t < 9.8) return STOP_X;
  const u = t - 9.8; return STOP_X + 34 * u * u + 26 * u; // eases away under the push-in, still in shot at 12.48 s
};

const HERO = "244, 244, 246", NEUTRAL = "148, 163, 184", CAR = "#D61F2C";
const sec = (f: number) => f / TICK;
const man = (x: number, G: number, s: number, p: Partial<Pose> = {}, facing: 1 | -1 = 1): Pose => ({ x, y: G - 156 * s, scale: s, facing, ...p });
const osc = (t: number, hz: number) => Math.sin(t * hz * Math.PI * 2);

// ---- backdrops -----------------------------------------------------------------------------------------------------------
const NightStreet: React.FC<{ t: number }> = ({ t }) => {
  const green = signalGreen(t);
  const lamp = green ? "34, 197, 94" : "239, 68, 68";
  return (
    <g>
      <defs>
        <linearGradient id="rsSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#05060C" /><stop offset="0.6" stopColor="#101528" /><stop offset="1" stopColor="#1A1F33" /></linearGradient>
        <linearGradient id="rsRoad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1C1F29" /><stop offset="1" stopColor="#0B0C11" /></linearGradient>
        <radialGradient id="rsGlow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor={`rgb(${lamp})`} stopOpacity="0.55" /><stop offset="1" stopColor={`rgb(${lamp})`} stopOpacity="0" /></radialGradient>
      </defs>
      <rect x={-700} y={-400} width={2600} height={2600} fill="url(#rsSky)" />
      {/* skyline with lit windows */}
      {[[-400, 480, 200], [-200, 560, 200], [0, 520, 200], [180, 430, 170], [330, 600, 220], [530, 470, 190], [700, 380, 200], [880, 540, 200], [1080, 450, 210], [1290, 560, 200], [1490, 420, 220]].map(([x, top, w], i) => (
        <g key={i}>
          <rect x={x} y={top} width={w} height={1130 - top} fill={i % 2 ? "#0E1220" : "#121729"} />
          {Array.from({ length: 18 }, (_, k) => {
            const wx = x + 22 + (k % 4) * (w / 4.4), wy = top + 30 + Math.floor(k / 4) * 70;
            return wy < 1080 && (k * 7 + i * 3) % 5 !== 0 ? <rect key={k} x={wx} y={wy} width={18} height={26} fill={(k + i) % 3 ? "#F5C96B" : "#8FB7FF"} opacity={0.32} /> : null;
          })}
        </g>
      ))}
      {/* far sidewalk, road, near kerb */}
      <rect x={-700} y={1120} width={2600} height={40} fill="#2A2F3D" />
      <rect x={-700} y={1160} width={2600} height={300} fill="url(#rsRoad)" />
      <rect x={-700} y={1460} width={2600} height={900} fill="#14161D" />
      <rect x={-700} y={1460} width={2600} height={10} fill="#3A4050" />
      {/* zebra crossing in front of the stop line + lane dashes */}
      {Array.from({ length: 6 }, (_, k) => { const x = STOP_X + 24 + k * 26; return <path key={k} d={`M ${x + 18} 1180 L ${x + 32} 1180 L ${x + 14} 1450 L ${x} 1450 Z`} fill="#E8EAF0" opacity={0.55} />; })}
      <rect x={STOP_X + 6} y={1170} width={8} height={290} fill="#E8EAF0" opacity={0.7} />
      {Array.from({ length: 10 }, (_, k) => <rect key={k} x={k * 240 - 540} y={1300} width={120} height={8} fill="#C9A227" opacity={0.5} />)}
      {/* wet-road reflection of the signal */}
      <ellipse cx={SIGNAL.x + SIGNAL.w / 2} cy={1390} rx={70} ry={18} fill={`rgb(${lamp})`} opacity={0.22} />
      {/* traffic signal */}
      <rect x={SIGNAL.x + SIGNAL.w / 2 - 8} y={SIGNAL.y + SIGNAL.h} width={16} height={1150 - SIGNAL.y - SIGNAL.h} fill="#2B2F3A" />
      <circle cx={SIGNAL.x + SIGNAL.w / 2} cy={green ? SIGNAL.y + 172 : SIGNAL.y + 38} r={120} fill="url(#rsGlow)" />
      <rect x={SIGNAL.x} y={SIGNAL.y} width={SIGNAL.w} height={SIGNAL.h} rx={14} fill="#15171E" stroke="#3A3F4C" strokeWidth={4} />
      {[0, 1, 2].map((k) => {
        const on = green ? k === 2 : k === 0, c = k === 0 ? "239, 68, 68" : k === 1 ? "250, 204, 21" : "34, 197, 94";
        return <circle key={k} cx={SIGNAL.x + SIGNAL.w / 2} cy={SIGNAL.y + 38 + k * 67} r={25} fill={on ? `rgb(${c})` : `rgba(${c},0.12)`}
          style={on ? { filter: `drop-shadow(0 0 16px rgb(${c})) drop-shadow(0 0 36px rgb(${c}))` } : undefined} />;
      })}
    </g>
  );
};

const Room: React.FC<{ tone?: "warm" | "cold"; lamp?: [number, number] }> = ({ tone = "warm", lamp }) => {
  const wall = tone === "warm" ? ["#1B1510", "#0B0806"] : ["#0D1422", "#05070D"];
  return (
    <g>
      <defs>
        <linearGradient id={`rsWall${tone}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={wall[1]} /><stop offset="0.55" stopColor={wall[0]} /><stop offset="1" stopColor={wall[1]} /></linearGradient>
        <radialGradient id={`rsLamp${tone}`} cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor={tone === "warm" ? "#FFD27A" : "#7FB2FF"} stopOpacity="0.45" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill={`url(#rsWall${tone})`} />
      <rect x={0} y={1300} width={1080} height={620} fill={tone === "warm" ? "#120E0A" : "#070A12"} />
      <rect x={0} y={1296} width={1080} height={6} fill={tone === "warm" ? "#3A2C1C" : "#1C2638"} />
      {lamp && <ellipse cx={lamp[0]} cy={lamp[1]} rx={460} ry={380} fill={`url(#rsLamp${tone})`} />}
    </g>
  );
};

const Outside: React.FC<{ t: number; scroll?: number; dark?: number }> = ({ t, scroll = 0, dark = 0 }) => (
  <g>
    <defs>
      <linearGradient id="rsRain" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#04060C" /><stop offset="1" stopColor="#0F1A2C" /></linearGradient>
    </defs>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#rsRain)" />
    {Array.from({ length: 9 }, (_, k) => {
      const x = (((k * 170 - t * scroll) % 1530) + 1530) % 1530 - 220;
      return <g key={k}><rect x={x} y={560 + (k % 3) * 70} width={150} height={740 - (k % 3) * 70} fill="#0B1220" /><rect x={x + 60} y={600 + (k % 3) * 70} width={14} height={20} fill="#7FB2FF" opacity={0.25} /></g>;
    })}
    {/* streetlamps streaking past */}
    {Array.from({ length: 4 }, (_, k) => { const x = (((k * 380 - t * scroll * 1.4) % 1520) + 1520) % 1520 - 200;
      return <g key={k}><rect x={x} y={760} width={8} height={540} fill="#1E2636" /><circle cx={x + 4} cy={760} r={60} fill="#9CC3FF" opacity={0.12} /></g>; })}
    <rect x={0} y={1300} width={1080} height={620} fill="#06080E" />
    <rect x={0} y={1296} width={1080} height={6} fill="#2A3A55" opacity={0.8} />
    {/* puddle reflections */}
    {[180, 520, 860].map((x, k) => <ellipse key={k} cx={(((x - t * scroll * 1.4) % 1200) + 1200) % 1200 - 60} cy={1330} rx={90} ry={10} fill="#4F7BC0" opacity={0.18} />)}
    {dark > 0 && <rect x={0} y={0} width={1080} height={1920} fill="#02040A" opacity={dark} />}
  </g>
);

// ---- props ---------------------------------------------------------------------------------------------------------------
const SportsCar: React.FC<{ front: number; driver?: boolean; brake?: number }> = ({ front, driver = false, brake = 0 }) => {
  const x = front - CAR_L, G = ROAD;
  const wheel = (cx: number) => (
    <g>
      <circle cx={cx} cy={G - 46} r={46} fill="#0A0A0C" />
      <circle cx={cx} cy={G - 46} r={26} fill="#9AA0AA" />
      <circle cx={cx} cy={G - 46} r={9} fill="#2A2D33" />
    </g>
  );
  return (
    <g>
      <ellipse cx={x + CAR_L / 2} cy={G + 4} rx={CAR_L * 0.52} ry={14} fill="#000" opacity={0.6} />
      {/* body: long low wedge */}
      <path d={`M ${x + 6} ${G - 58} L ${x + 18} ${G - 118} Q ${x + 60} ${G - 132} ${x + 150} ${G - 136} L ${x + 230} ${G - 196} Q ${x + 300} ${G - 214} ${x + 370} ${G - 196}
        L ${x + 450} ${G - 142} Q ${x + 530} ${G - 132} ${x + CAR_L - 4} ${G - 100} L ${x + CAR_L} ${G - 62} Q ${x + CAR_L - 6} ${G - 40} ${x + CAR_L - 30} ${G - 40} L ${x + 30} ${G - 40} Q ${x + 6} ${G - 42} ${x + 6} ${G - 58} Z`}
        fill={CAR} stroke="#5A0A10" strokeWidth={4} />
      <path d={`M ${x + 40} ${G - 116} Q ${x + 280} ${G - 128} ${x + CAR_L - 30} ${G - 112}`} fill="none" stroke="#FF8A8F" strokeWidth={5} opacity={0.6} />
      {/* windows */}
      <path d={`M ${x + 244} ${G - 186} Q ${x + 300} ${G - 202} ${x + 362} ${G - 188} L ${x + 424} ${G - 144} L ${x + 216} ${G - 144} Z`} fill="#1C2433" stroke="#0A0D14" strokeWidth={3} />
      <line x1={x + 312} y1={G - 196} x2={x + 312} y2={G - 144} stroke="#0A0D14" strokeWidth={5} />
      {driver && <g><circle cx={x + 340} cy={G - 168} r={17} fill="#F4F4F6" style={{ filter: "drop-shadow(0 0 8px rgba(250,204,21,0.9))" }} /><line x1={x + 336} y1={G - 152} x2={x + 330} y2={G - 144} stroke="#F4F4F6" strokeWidth={10} /></g>}
      {wheel(x + 118)}
      {wheel(x + CAR_L - 112)}
      {/* lights */}
      <rect x={x + CAR_L - 26} y={G - 98} width={22} height={12} rx={4} fill="#FFF4C2" style={{ filter: "drop-shadow(0 0 10px #FFF4C2)" }} />
      <path d={`M ${x + CAR_L} ${G - 92} L ${x + CAR_L + 260} ${G - 120} L ${x + CAR_L + 260} ${G - 40} Z`} fill="#FFF4C2" opacity={0.08} />
      <rect x={x + 6} y={G - 106} width={18} height={14} rx={4} fill="#FF2A2A" style={{ filter: `drop-shadow(0 0 ${6 + 18 * brake}px #FF2A2A)` }} />
    </g>
  );
};

const Hero: React.FC<{ pose: Pose; dim?: boolean; G?: number; glow?: number }> = ({ pose, dim = false, G, glow = 1 }) =>
  <Racer pose={pose} color={HERO} focus={dim ? null : "gold"} glow={glow} groundY={G} />;
const Extra: React.FC<{ pose: Pose; G?: number }> = ({ pose, G }) => <Racer pose={pose} color={NEUTRAL} focus={null} glow={0.4} groundY={G} />;

const Desk: React.FC<{ x: number; G: number; screen?: string }> = ({ x, G, screen }) => (
  <g>
    <rect x={x - 150} y={G - 150} width={300} height={16} fill="#3B2A1A" />
    <rect x={x - 140} y={G - 134} width={12} height={134} fill="#2A1E12" />
    <rect x={x + 128} y={G - 134} width={12} height={134} fill="#2A1E12" />
    {screen && <g><rect x={x - 70} y={G - 270} width={140} height={100} rx={6} fill="#0A0E16" stroke="#2C3445" strokeWidth={5} /><rect x={x - 60} y={G - 262} width={120} height={84} fill={screen} opacity={0.85} /><rect x={x - 8} y={G - 170} width={16} height={20} fill="#2C3445" /></g>}
  </g>
);
const Box: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g><rect x={x - 60 * s} y={y - 100 * s} width={120 * s} height={100 * s} fill="#A87A45" stroke="#5E4022" strokeWidth={4} /><rect x={x - 60 * s} y={y - 56 * s} width={120 * s} height={12 * s} fill="#C9A36B" opacity={0.7} /></g>
);
const Clock: React.FC<{ text: string; x: number; y: number; w: number; blink?: number; color?: string }> = ({ text, x, y, w, blink, color = "#FF3B3B" }) => {
  const f = useTick();
  const on = blink === undefined || f - blink < 0.25 * TICK || Math.floor((f - blink - 0.25 * TICK) / 8) % 2 === 1; // bright for the first 0.25 s (Codex item 2)
  return (
    <g>
      <rect x={x - w / 2} y={y} width={w} height={w * 0.37} rx={24} fill="#0B0C10" stroke="#2C2F38" strokeWidth={8} />
      <text x={x} y={y + w * 0.29} textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight={800} fontSize={w * 0.28} fill={color} opacity={on ? 1 : 0.25}
        style={{ filter: `drop-shadow(0 0 14px ${color})` }}>{text}</text>
    </g>
  );
};

// ---- the shots -----------------------------------------------------------------------------------------------------------
const G0 = 1300, S = 1.25; // montage floor line and stickman scale (~ 390 px tall)
// Codex QA of 87d718a (item 3): in the rain the hero sits ON the ground with his back on the alley wall (x 620), knees up and both
// boots flat; the rise first plants the front boot and leans the weight over it, then extends. The hip height is solved from the
// leg angles every frame so the lowest boot always sits exactly on the floor line (never in the air, never through it).
type Sit = { x: number; torso: number; head: number; legF: [number, number]; legB: [number, number]; armF: [number, number]; armB: [number, number] };
const D = Math.PI / 180;
const footDrop = (l: [number, number]) => (80 * Math.cos(l[0] * D) + 76 * Math.cos((l[0] - l[1]) * D)) * S;
export const planted = (p: Sit): Pose => ({ ...p, y: G0 - Math.max(footDrop(p.legF), footDrop(p.legB)), scale: S, facing: -1 });
export const SLUMP: Sit = { x: 600, torso: -16, head: 50, legF: [138, 120], legB: [130, 112], armF: [64, 50], armB: [52, 60] };
const CROUCH: Sit = { x: 572, torso: 38, head: 0, legF: [118, 128], legB: [64, 120], armF: [70, 40], armB: [40, 50] };
const STAND: Sit = { x: 540, torso: 0, head: -6, legF: [4, 0], legB: [-4, 0], armF: [16, 70], armB: [-16, 70] };
const mix = (a: Sit, b: Sit, k: number): Sit => ({ x: lerp(a.x, b.x, k), torso: lerp(a.torso, b.torso, k), head: lerp(a.head, b.head, k),
  legF: [lerp(a.legF[0], b.legF[0], k), lerp(a.legF[1], b.legF[1], k)], legB: [lerp(a.legB[0], b.legB[0], k), lerp(a.legB[1], b.legB[1], k)],
  armF: [lerp(a.armF[0], b.armF[0], k), lerp(a.armF[1], b.armF[1], k)], armB: [lerp(a.armB[0], b.armB[0], k), lerp(a.armB[1], b.armB[1], k)] });
export const risePose = (u: number) => planted(u < 0.45 ? mix(SLUMP, CROUCH, smooth(u / 0.45)) : mix(CROUCH, STAND, smooth((u - 0.45) / 0.55)));

const Street: React.FC<{ t: number }> = ({ t }) => {
  const G = 1120; // far sidewalk (father + child)
  const walkOff = clamp((t - 8.4) / 2.8);
  const fx = lerp(610, -140, smooth(walkOff)), kx = fx + 86;
  const step = walkOff > 0 && walkOff < 1 ? walk(t * 9, 0.9) : {};
  const point = t >= 2.2 && t < 5.4;
  const kid = man(kx, G, 0.62, point ? { ...step, armF: [128, 0], head: 6 } : { ...step, armF: [-10, 14] }, -1);
  const dad = man(fx, G, 0.95, t >= 5.4 && t < 8.4 ? { armF: [34, 60], head: -4, ...step } : { ...step, armB: [-14, 10] }, -1);
  const brake = t < 1.6 ? clamp(t / 0.6) : t < 9.8 ? 0.6 : 0;
  return (
    <StreetZoom t={t}>
      <NightStreet t={t} />
      <Extra pose={dad} G={G} />
      <Extra pose={kid} G={G} />
      <SportsCar front={carFront(t)} brake={brake} driver />
      {/* Codex re-QA of 849a807: the child's bubble sits ~110 px higher (clear of the father's face) and has faded out before
          the father's opens at 5.4 s */}
      <Bubble x={kx - 10} y={G - 345} text="DAD, LOOK AT THAT CAR!" at={fr(2.2)} hold={fr(2.8)} side={-1} />
      <Bubble x={fx} y={G - 340} text="SOME ARE BORN LUCKY." at={fr(5.4)} hold={fr(2.9)} side={-1} />
    </StreetZoom>
  );
};

const Shot: React.FC<{ name: ShotName; u: number; t: number; d: number }> = ({ name, u, t, d }) => {
  const k = clamp(u / d);
  switch (name) {
    case "alarm":
      return <g><Room tone="cold" lamp={[540, 1000]} /><rect x={200} y={1180} width={680} height={120} fill="#1A1A22" /><Clock text="05:00" x={540} y={900 + osc(u, 9) * 4} w={560} blink={fr(CUT)} /></g>;
    case "wake": {
      const up = smooth(u / 0.55);
      return (
        <g><Room tone="cold" lamp={[300, 760]} />
          <rect x={260} y={1150} width={640} height={60} rx={14} fill="#2B3550" /><rect x={260} y={1210} width={640} height={90} fill="#1A2033" /><rect x={250} y={1080} width={24} height={220} fill="#151A28" />
          <Clock text="05:00" x={170} y={1080} w={190} />
          <Hero pose={{ x: 470, y: 1150, scale: S, torso: lerp(-82, -4, up), head: lerp(-10, 4, up), legF: [86, 0], legB: [90, 4], armF: [lerp(-10, 40, up), 30], armB: [lerp(10, -20, up), 20] }} />
        </g>
      );
    }
    case "pushups": {
      const dn = (1 - Math.cos(u * 2 * Math.PI * 1.25)) / 2; // 0 = arms straight, 1 = chest down
      const hS = lerp(150, 88, dn), T = lerp(72, 80, dn), hH = hS - 140 * Math.cos((T * Math.PI) / 180);
      const legA = (Math.acos(clamp(hH / 195)) * 180) / Math.PI;
      const hipX = 400;
      return (
        <g><Room tone="warm" lamp={[540, 900]} />
          <rect x={160} y={G0 - 6} width={760} height={10} rx={5} fill="#5B3B9A" opacity={0.8} />
          <Hero G={G0} pose={{ x: hipX, y: G0 - hH, scale: S, torso: T, head: -70, legF: [-legA, 0], legB: [-legA + 3, 0], armF: [lerp(-T + 90, -51, dn) * 0 + lerp(-(T - 90) - 0, -51, dn), lerp(0, 107, dn)], armB: [lerp(-(T - 90), -51, dn) - 4, lerp(0, 107, dn)] }} />
        </g>
      );
    }
    case "bike": {
      const cx = 540, wy = G0 - 70, ph = u * 2 * Math.PI * 1.6;
      return (
        <g><Outside t={t} scroll={900} />
          {[cx - 150, cx + 150].map((x, i) => <g key={i}><circle cx={x} cy={wy} r={70} fill="none" stroke="#C9CED8" strokeWidth={8} />{[0, 60, 120].map((a) => <line key={a} x1={x + 66 * Math.cos(((a + u * 720) * Math.PI) / 180)} y1={wy + 66 * Math.sin(((a + u * 720) * Math.PI) / 180)} x2={x - 66 * Math.cos(((a + u * 720) * Math.PI) / 180)} y2={wy - 66 * Math.sin(((a + u * 720) * Math.PI) / 180)} stroke="#6B7280" strokeWidth={3} />)}</g>)}
          <path d={`M ${cx - 150} ${wy} L ${cx - 30} ${wy} L ${cx - 70} ${wy - 120} L ${cx + 110} ${wy - 120} L ${cx + 150} ${wy} M ${cx - 30} ${wy} L ${cx + 110} ${wy - 120} M ${cx + 110} ${wy - 120} L ${cx + 126} ${wy - 170}`} fill="none" stroke="#38BDF8" strokeWidth={10} strokeLinejoin="round" />
          <rect x={cx - 230} y={wy - 330} width={130} height={110} rx={10} fill="#F59E0B" stroke="#7C4A03" strokeWidth={5} transform={`rotate(-8 ${cx - 165} ${wy - 275})`} />
          <Hero pose={{ x: cx - 70, y: wy - 132, scale: S, torso: 34, head: -14, armF: [96, -10], armB: [90, -6], legF: [60 + 30 * Math.sin(ph), 40 + 35 * Math.cos(ph)], legB: [60 - 30 * Math.sin(ph), 40 - 35 * Math.cos(ph)] }} />
        </g>
      );
    }
    case "study": {
      const write = osc(u, 3) * 6;
      return (
        <g><Room tone="warm" lamp={[700, 980]} />
          <Desk x={680} G={G0} />
          <path d={`M 760 ${G0 - 150} L 790 ${G0 - 290} L 740 ${G0 - 320}`} fill="none" stroke="#2D2D2D" strokeWidth={8} /><path d={`M 700 ${G0 - 340} L 780 ${G0 - 300} L 720 ${G0 - 280} Z`} fill="#3A3A3A" />
          <path d={`M 740 ${G0 - 300} L 600 ${G0 - 150} L 860 ${G0 - 150} Z`} fill="#FFD27A" opacity={0.12} />
          <rect x={590} y={G0 - 162} width={120} height={12} fill="#E5E7EB" /><rect x={650} y={G0 - 162} width={4} height={12} fill="#9CA3AF" />
          <rect x={330} y={G0 - 112} width={110} height={14} fill="#2A1E12" /><rect x={378} y={G0 - 98} width={12} height={98} fill="#2A1E12" />
          <Hero pose={{ x: 400, y: G0 - 122, scale: S, torso: 26, head: 22, legF: [88, 88], legB: [84, 86], armF: [70 + write, 56], armB: [62, 70] }} />
        </g>
      );
    }
    case "jog":
      return <g><Outside t={t} scroll={520} /><Hero G={G0} pose={man(520, G0, S, { ...walk(u * 2 * Math.PI * 2.2, 1.7), torso: 12, head: -6, y: G0 - 156 * S + 6 + Math.abs(osc(u, 4.4)) * -10 })} /></g>;
    case "plan": {
      const notes = [[300, 560, "#FACC15"], [440, 540, "#38BDF8"], [580, 580, "#F472B6"], [360, 700, "#34D399"], [520, 720, "#FACC15"], [660, 700, "#38BDF8"], [430, 860, "#F472B6"], [600, 850, "#34D399"]] as const;
      const shown = Math.floor(3 + k * notes.length);
      return (
        <g><Room tone="warm" lamp={[520, 760]} />
          <rect x={230} y={480} width={560} height={500} rx={12} fill="#2A2118" stroke="#4A3A28" strokeWidth={6} />
          {notes.slice(0, Math.min(notes.length, shown)).map(([x, y, c], i) => <rect key={i} x={x} y={y} width={96} height={96} fill={c} opacity={0.9} transform={`rotate(${(i % 3) * 4 - 4} ${x + 48} ${y + 48})`} />)}
          <path d="M 348 608 L 488 588 L 628 628 M 408 748 L 568 768" stroke="#F4F4F6" strokeWidth={4} fill="none" strokeDasharray="10 8" opacity={0.6} />
          <Hero G={G0} pose={man(820, G0, S, { armF: [150 + osc(u, 1.5) * 8, 10], armB: [-8, 18], head: -12 }, -1)} />
        </g>
      );
    }
    case "boxes": {
      const lift = smooth(k * 1.2);
      return (
        <g><Room tone="warm" lamp={[540, 900]} />
          <Box x={720} y={G0} /><Box x={720} y={G0 - 100} /><Box x={720} y={G0 - 200} />
          <Box x={lerp(470, 560, lift)} y={lerp(G0 - 140, G0 - 300, lift)} />
          <Hero G={G0} pose={man(400, G0, S, { torso: lerp(16, 2, lift), armF: [lerp(70, 100, lift), 20], armB: [lerp(62, 92, lift), 24], legF: [10, 10], legB: [-6, 4] })} />
        </g>
      );
    }
    case "pullup": {
      const up = (1 - Math.cos(u * 2 * Math.PI * 1.1)) / 2, barY = 640;
      const arm = lerp(0, 1, up);
      return (
        <g><Room tone="warm" lamp={[540, 700]} />
          <rect x={240} y={barY - 8} width={600} height={16} rx={8} fill="#9CA3AF" /><rect x={240} y={barY} width={14} height={G0 - barY} fill="#4B5563" /><rect x={826} y={barY} width={14} height={G0 - barY} fill="#4B5563" />
          <Hero pose={{ x: 540, y: barY + 112 * S + 150 * S - 120 * S * arm + 30, scale: S, torso: 0, head: lerp(10, -6, up), armF: [lerp(172, 150, arm), lerp(0, -110, arm) * -1 * -1], armB: [lerp(-172, -150, arm), lerp(0, 110, arm)], legF: [14, 30], legB: [6, 40] }} />
        </g>
      );
    }
    case "tired":
      return (
        <g><Room tone="cold" lamp={[640, 1000]} />
          <Desk x={640} G={G0} screen="#3B82F6" />
          <Clock text="02:47" x={240} y={600} w={240} color="#60A5FA" />
          <rect x={430} y={G0 - 112} width={110} height={14} fill="#1A2236" /><rect x={478} y={G0 - 98} width={12} height={98} fill="#1A2236" />
          <Hero pose={{ x: 500, y: G0 - 122, scale: S, torso: 62 + osc(u, 0.6) * 3, head: 40, legF: [88, 88], legB: [84, 86], armF: [80, 80], armB: [72, 90] }} glow={0.6} />
        </g>
      );
    case "slump":
      return (
        <g><Outside t={t} dark={0.25} />
          <rect x={620} y={420} width={460} height={880} fill="#0A0F1A" /><rect x={620} y={420} width={10} height={880} fill="#1B2638" />
          <Hero dim glow={0.35} G={G0} pose={planted(SLUMP)} />
        </g>
      );
    case "rise": {
      const r = smooth(u / 1.0);
      return (
        <g><Outside t={t} dark={0.25 * (1 - r)} />
          <rect x={620} y={420} width={460} height={880} fill="#0A0F1A" /><rect x={620} y={420} width={10} height={880} fill="#1B2638" />
          <ellipse cx={500} cy={760} rx={300 * r} ry={520 * r} fill="#FACC15" opacity={0.08 * r} />
          <Hero dim={r < 0.35} glow={lerp(0.35, 1, r)} G={G0} pose={risePose(u)} />
        </g>
      );
    }
    case "work":
      return (
        <g><Room tone="warm" lamp={[600, 960]} />
          <Desk x={640} G={G0} screen="#22C55E" />
          <rect x={430} y={G0 - 112} width={110} height={14} fill="#2A1E12" /><rect x={478} y={G0 - 98} width={12} height={98} fill="#2A1E12" />
          <Hero pose={{ x: 500, y: G0 - 122, scale: S, torso: 14, head: -4, legF: [88, 88], legB: [84, 86], armF: [76 + osc(u, 6) * 6, 40], armB: [70 - osc(u, 6) * 6, 46] }} />
        </g>
      );
    case "deal":
      return (
        <g><Room tone="warm" lamp={[540, 900]} />
          <rect x={300} y={520} width={480} height={300} rx={8} fill="#16120D" stroke="#3A2C1C" strokeWidth={6} />
          <Hero G={G0} pose={man(400, G0, S, { armF: [72 + osc(u, 3) * 5, 8], armB: [-10, 16] })} />
          <Extra G={G0} pose={man(680, G0, S, { armF: [72 - osc(u, 3) * 5, 8], armB: [-10, 16] }, -1)} />
        </g>
      );
    case "chart": {
      const n = 7, pts = Array.from({ length: n }, (_, i) => [260 + i * 90, 940 - (i * 34 + (i % 2) * -20 + i * i * 4)]), reveal = 2 + Math.floor(k * (n - 1));
      return (
        <g><Room tone="warm" lamp={[540, 800]} />
          <rect x={220} y={520} width={640} height={470} rx={12} fill="#08110B" stroke="#1F3A27" strokeWidth={6} />
          {[0, 1, 2, 3].map((i) => <line key={i} x1={240} x2={840} y1={600 + i * 100} y2={600 + i * 100} stroke="#1C2A20" strokeWidth={2} />)}
          <polyline points={pts.slice(0, reveal).map((p) => p.join(",")).join(" ")} fill="none" stroke="#22C55E" strokeWidth={10} strokeLinejoin="round" style={{ filter: "drop-shadow(0 0 10px #22C55E)" }} />
          <Hero G={G0} pose={man(780, G0, S, { armF: [138, 4], armB: [-8, 16], head: -10 }, -1)} />
        </g>
      );
    }
    case "team":
      return (
        <g><Room tone="warm" lamp={[540, 860]} />
          {[230, 540, 850].map((x, i) => <g key={i}><Desk x={x} G={1010} screen={i === 1 ? "#22C55E" : "#3B82F6"} /><Extra pose={man(x - 60, 1010, 0.7, { torso: 10, armF: [70 + osc(u + i, 5) * 5, 40], armB: [64, 44] })} G={1010} /></g>)}
          <Hero G={G0 + 120} pose={man(540, G0 + 120, S, { armF: [40, 120], armB: [40, 120], head: -6 })} />
        </g>
      );
    case "garage": {
      const open = smooth(k * 1.3);
      return (
        <g><Room tone="cold" />
          <rect x={200} y={560} width={680} height={740} fill="#FFE9A8" opacity={0.85} />
          <ellipse cx={540} cy={1260} rx={300} ry={40} fill="#FFE9A8" opacity={0.3} />
          <rect x={200} y={560} width={680} height={740 * (1 - open)} fill="#3A4152" />
          {Array.from({ length: 8 }, (_, i) => 560 + i * 92).filter((y) => y < 560 + 740 * (1 - open)).map((y) => <rect key={y} x={200} y={y} width={680} height={6} fill="#262B36" />)}
          <rect x={180} y={540} width={720} height={24} fill="#1A1E27" />
          <Hero G={G0 + 140} pose={man(540, G0 + 140, S, { armF: [-6, 14], armB: [6, 14], head: -8 }, -1)} />
        </g>
      );
    }
    case "jar": {
      const fill = lerp(0.2, 0.85, k), top = 1300 - 520 * fill;
      return (
        <g><Room tone="warm" lamp={[540, 960]} />
          <rect x={360} y={760} width={360} height={540} rx={40} fill="#8FB7FF" opacity={0.12} stroke="#CFE0FF" strokeWidth={6} />
          <rect x={370} y={top} width={340} height={1290 - top} rx={30} fill="#FACC15" opacity={0.85} />
          {Array.from({ length: 10 }, (_, i) => <ellipse key={i} cx={390 + ((i * 37) % 300)} cy={top + 10 + (i % 3) * 14} rx={22} ry={8} fill="#FDE68A" />)}
          <ellipse cx={540 + osc(u, 2) * 4} cy={lerp(620, top - 10, (u * 2.5) % 1)} rx={22} ry={22} fill="#FDE68A" style={{ filter: "drop-shadow(0 0 8px #FACC15)" }} />
          <Hero G={G0 + 140} pose={man(820, G0 + 140, S, { armF: [128, 20], armB: [-8, 16], head: 6 }, -1)} />
        </g>
      );
    }
    case "keys":
      return (
        <g><Room tone="warm" lamp={[540, 900]} />
          <SportsCar front={1000} />
          <Extra G={G0 + 140} pose={man(660, G0 + 140, S, { armF: [78, 6], armB: [-8, 16] }, -1)} />
          <Hero G={G0 + 140} pose={man(400, G0 + 140, S, { armF: [76, 8], armB: [-8, 16] })} />
          <g transform={`translate(${520 + osc(u, 4) * 6} ${G0 + 140 - 156 * S - 66})`} style={{ filter: "drop-shadow(0 0 10px #FACC15)" }}><circle r={16} fill="none" stroke="#FACC15" strokeWidth={6} /><rect x={12} y={-5} width={38} height={10} fill="#FACC15" /></g>
        </g>
      );
    case "enter": {
      const e = smooth(k * 1.4);
      return (
        <StreetZoom><NightStreet t={FINAL} />
          <SportsCar front={ENTER_FRONT} driver={e > 0.85} />
          {e <= 0.85 && <Hero G={ROAD} pose={man(lerp(220, 360, e), ROAD, 1.05, { ...walk(u * 9, 0.7 * (1 - e)), armF: [lerp(20, 70, e), 20] })} />}
        </StreetZoom>
      );
    }
    case "final":
      return <StreetZoom t={t}><NightStreet t={t} /><SportsCar front={carFront(t)} driver /></StreetZoom>;
    default:
      return null;
  }
};

const Scene: React.FC<{ race: RaceSpec }> = () => {
  const f = useTick();
  const t = sec(f);
  const s = shotAt(t);
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      {s.name === "street" ? <Street t={t} /> : <Shot name={s.name} u={t - s.t0} t={t} d={s.t1 - s.t0} />}
    </svg>
  );
};

const RAIN: ShotName[] = ["bike", "jog", "slump", "rise"];
export const VO_WINDOWS: [number, number][] = [[1.2, 3.34], [13.0, 14.88], [21.8, 24.23], [29.6, 31.38]]; // the fixture's Adam lines
export const results: LayoutKit = {
  Scene,
  pos: () => ({ x: 540, y: 850 }),
  wide: () => ({ x: 540, y: 850 }),
  live: (_r, f) => { const t = sec(f); return t < CUT ? "BORN LUCKY?" : t < FINAL ? 'HIS "LUCK"' : undefined; },
  milestone: (_r, f) => (sec(f) < CUT ? 0 : sec(f) < FINAL ? 1 : 2),
  weather: (_r, f) => { const n = shotAt(sec(f)).name; return RAIN.includes(n) ? { kind: "rain", k: n === "slump" ? 1 : n === "rise" ? 0.6 : 0.8 } : { kind: "clear", k: 0 }; },
  impacts: () => [fr(CUT), fr(21.8)],
  sfx: (): Sfx[] => [
    { name: "air-whoosh", at: fr(0.9), volume: 0.5 }, // brakes
    { name: "soft-pop", at: fr(2.2), volume: 0.35 }, // the child's bubble
    { name: "soft-pop", at: fr(5.4), volume: 0.35 }, // the father's bubble
    { name: "chime", at: fr(GREEN_AT), volume: 0.3 }, // the signal turns green
    { name: "whoosh", at: fr(9.8), volume: 0.6 }, // the car pulls away
    { name: "day100-drop", at: fr(CUT), volume: 0.22 }, // hard cut to the alarm (Codex item 5: lower, so its tail clears line 2 at 13.0)
    // a cut tick on every montage cut, except inside a spoken line (+0.15 s either side) — nothing competes with the words
    ...SHOTS.slice(1, -1).filter(([, at]) => !VO_WINDOWS.some(([a, b]) => at > a - 0.15 && at < b + 0.15)).map(([, at]) => ({ name: "tap", at: fr(at), volume: 0.28 })),
    { name: "thunder", at: fr(21.8), volume: 0.4 }, // slumped in the rain
    { name: "sub-drop", at: fr(23.0), volume: 0.4 }, // stands back up (under line 3)
    { name: "chime", at: fr(25.8), volume: 0.35 }, // green chart
    { name: "clank", at: fr(28.2), volume: 0.3 }, // coins
    { name: "chime", at: fr(29.0), volume: 0.4 }, // keys
    { name: "deep-hit", at: fr(FINAL), volume: 0.3 }, // back at the green light (under line 4)
    { name: "whoosh", at: fr(FINAL + 0.3), volume: 0.25 },
  ],
};
