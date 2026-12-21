import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { sans } from "../../fonts";
import type { LayoutKit, Sfx } from "./kit";
import type { RaceSpec } from "./spec";
import { fr, STAGE_MID } from "./spec";
import { BasementDefs, BasementLight, BasementRoom, Desk, FLOOR7, Folder, Pendant } from "./Basement";

// Dark-lamp two-figure dialogue (Gemini assignment, Dec 21 2026, 3:46 AM PKT): one static 1× wide shot of a dark concrete
// room under a single warm hanging lamp. Speaker A (left, dark grey, pleading open hand) and Speaker B (right, pitch-black
// silhouette, calm half-lidded eyes) face each other. The voiced lines (race.voiceover with speaker + per-word timings)
// drive the lip-sync on the active speaker and the word-by-word subtitles between them; blinks, breathing, a slow lamp sway
// and two tears on A (the car confession and the final admission) are timed from the same lines. Drawn in SVG, so the
// picture always follows the committed voice timings (nothing is baked).

type Line = NonNullable<RaceSpec["voiceover"]>[number];

const W = 1080;
const H = 1920;
const FLOOR = 1185; // where the wall meets the floor
const GROUND = 1418; // the figures' feet
const LAMP = { x: 540, top: 0, shade: 262, bottom: 318 };
const A_X = 335;
const B_X = 745;
const HEAD_Y = 690;
const HEAD_R = 112;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x: number) => { const k = clamp(x); return k * k * (3 - 2 * k); };
const win = (t: number, a: number, b: number, fade = 0.35) => ease((t - a) / fade) * (1 - ease((t - b) / fade));
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 1000) / 1000; };

function lines(r: RaceSpec): Line[] {
  return (r.voiceover ?? []).filter((l) => l.speaker && l.words && l.text);
}

// the lines that carry an acting cue (`acts` in the fixture): cue times come from the voiced timeline, never hard-coded seconds.
//   tear     a tear wells in A's eye and rolls        sad / calm  A's sad face from this line until the next "calm" line
//   sigh     A's shoulders drop for the line          lookdown    A looks at the floor, hand dips
//   protest  A's brows lift and knit                  smile       a brief small smile on A
//   lookup   A looks up, puzzled                      lower / raise  A's open hand lowers through a long answer until "raise"
//   relief   the closing beat: both figures smile, A's eyes soften
function cued(r: RaceSpec, act: string): Line[] {
  return lines(r).filter((l) => l.acts?.includes(act));
}

// how open the speaker's mouth is at time t: a syllable-paced envelope inside every spoken word
function mouth(r: RaceSpec, who: "A" | "B", t: number) {
  for (const l of lines(r)) {
    if (l.speaker !== who || t < l.at - 0.05 || t > l.at + l.dur + 0.05) continue;
    for (const [w, s, e] of l.words!) {
      const a = l.at + s, b = l.at + e;
      if (t < a || t > b) continue;
      const k = (t - a) / Math.max(0.06, b - a);
      const env = Math.pow(Math.sin(Math.PI * k), 0.6);
      const syll = b - a > 0.22 ? 0.62 + 0.38 * Math.abs(Math.sin(Math.PI * (t - a) * 5.2 + hash(w) * 3)) : 1;
      return env * syll * (0.6 + 0.4 * hash(w + who));
    }
  }
  return 0;
}

function speaking(r: RaceSpec, who: "A" | "B", t: number) {
  return lines(r).some((l) => l.speaker === who && t >= l.at - 0.1 && t <= l.at + l.dur + 0.15);
}

// eyes close for ~0.13 s every few seconds (deterministic, different rhythm per figure)
function blink(t: number, seed: number) {
  const period = 3.7 + seed * 0.9;
  const phase = (t + seed * 1.7) % period;
  const offset = 0.6 * Math.sin(Math.floor((t + seed * 1.7) / period) * 12.9898 + seed);
  const at = period * 0.5 + offset;
  const d = Math.abs(phase - at);
  return d < 0.07 ? 1 : d < 0.14 ? 1 - (d - 0.07) / 0.07 : 0;
}

// ── the room ────────────────────────────────────────────────────────────────────────────────────────────────────────────
const Room: React.FC<{ t: number }> = ({ t }) => {
  const flicker = 0.97 + 0.03 * Math.sin(t * 7.3) * Math.sin(t * 2.1 + 1);
  return (
    <>
      <defs>
        <filter id="dlConcrete" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={7} result="fine" />
          <feTurbulence type="fractalNoise" baseFrequency="0.011 0.02" numOctaves={3} seed={3} result="blot" />
          <feColorMatrix in="fine" type="matrix" values="0 0 0 0 0.6  0 0 0 0 0.58  0 0 0 0 0.55  0 0 0 0.09 0" result="fineC" />
          <feColorMatrix in="blot" type="matrix" values="0 0 0 0 0.05  0 0 0 0 0.05  0 0 0 0 0.05  0 0 0 0.4 -0.1" result="blotC" />
          <feMerge><feMergeNode in="blotC" /><feMergeNode in="fineC" /></feMerge>
        </filter>
        <linearGradient id="dlWall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#141312" />
          <stop offset="0.55" stopColor="#1d1b19" />
          <stop offset="1" stopColor="#151413" />
        </linearGradient>
        <linearGradient id="dlFloor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#191816" />
          <stop offset="1" stopColor="#0b0b0a" />
        </linearGradient>
        <linearGradient id="dlCone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd9a3" stopOpacity={0.3 * flicker} />
          <stop offset="0.55" stopColor="#ffcf8f" stopOpacity={0.1 * flicker} />
          <stop offset="1" stopColor="#ffcf8f" stopOpacity={0.02} />
        </linearGradient>
        <radialGradient id="dlPool" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd8a0" stopOpacity={0.32 * flicker} />
          <stop offset="0.6" stopColor="#ffcf8f" stopOpacity={0.1 * flicker} />
          <stop offset="1" stopColor="#ffcf8f" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="dlWallGlow" cx="0.5" cy="0.18" r="0.62">
          <stop offset="0" stopColor="#ffd9a3" stopOpacity={0.2 * flicker} />
          <stop offset="0.45" stopColor="#ffcf8f" stopOpacity={0.07 * flicker} />
          <stop offset="1" stopColor="#000" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="dlBulb" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff3d6" stopOpacity={flicker} />
          <stop offset="0.35" stopColor="#ffd28a" stopOpacity={0.55 * flicker} />
          <stop offset="1" stopColor="#ffb85c" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="dlVignette" cx="0.5" cy="0.45" r="0.75">
          <stop offset="0.45" stopColor="#000" stopOpacity={0} />
          <stop offset="1" stopColor="#000" stopOpacity={0.78} />
        </radialGradient>
        <filter id="dlSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14" /></filter>
        <filter id="dlSofter" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="30" /></filter>
      </defs>
      {/* wall + floor, with a concrete texture and the form-work seams */}
      <rect x={0} y={0} width={W} height={FLOOR} fill="url(#dlWall)" />
      <rect x={0} y={FLOOR} width={W} height={H - FLOOR} fill="url(#dlFloor)" />
      <rect x={0} y={0} width={W} height={H} filter="url(#dlConcrete)" />
      {[96, 300, 780, 984].map((x) => <rect key={x} x={x} y={0} width={3} height={FLOOR} fill="#0c0b0b" opacity={0.55} />)}
      {[[150, 560], [880, 640]].map(([x, y]) => <rect key={x} x={x - 70} y={y} width={140} height={FLOOR - y} fill="#0f0e0d" opacity={0.45} />)}
      <rect x={0} y={FLOOR - 2} width={W} height={4} fill="#0a0909" opacity={0.8} />
      <rect x={0} y={FLOOR + 2} width={W} height={2} fill="#2a2722" opacity={0.35} />
      {/* the warm light: a glow on the wall, the cone, the pool on the floor */}
      <rect x={0} y={0} width={W} height={FLOOR + 120} fill="url(#dlWallGlow)" />
      <polygon points={`${LAMP.x - 92},${LAMP.bottom} ${LAMP.x + 92},${LAMP.bottom} ${W + 40},${GROUND + 160} ${-40},${GROUND + 160}`} fill="url(#dlCone)" style={{ mixBlendMode: "screen" }} />
      <ellipse cx={540} cy={GROUND + 18} rx={500} ry={128} fill="url(#dlPool)" style={{ mixBlendMode: "screen" }} />
    </>
  );
};

const Lamp: React.FC<{ t: number }> = ({ t }) => {
  const sway = 0.5 * Math.sin(t * 0.55) + 0.2 * Math.sin(t * 1.3 + 0.4);
  return (
    <g transform={`rotate(${sway} ${LAMP.x} 0)`}>
      <ellipse cx={LAMP.x} cy={LAMP.bottom + 8} rx={250} ry={120} fill="url(#dlBulb)" opacity={0.75} />
      <rect x={LAMP.x - 3} y={0} width={6} height={LAMP.shade + 4} fill="#0d0d0d" />
      <path d={`M ${LAMP.x - 26} ${LAMP.shade} Q ${LAMP.x} ${LAMP.shade - 26} ${LAMP.x + 26} ${LAMP.shade} L ${LAMP.x + 96} ${LAMP.bottom} L ${LAMP.x - 96} ${LAMP.bottom} Z`} fill="#1b1a19" />
      <path d={`M ${LAMP.x - 26} ${LAMP.shade} Q ${LAMP.x} ${LAMP.shade - 26} ${LAMP.x + 26} ${LAMP.shade} L ${LAMP.x + 40} ${LAMP.shade + 18} L ${LAMP.x - 40} ${LAMP.shade + 18} Z`} fill="#3a3632" opacity={0.6} />
      <ellipse cx={LAMP.x} cy={LAMP.bottom} rx={96} ry={13} fill="#ffe2b0" />
      <ellipse cx={LAMP.x} cy={LAMP.bottom + 1} rx={56} ry={8} fill="#fff6e2" />
    </g>
  );
};

// ── the figures ─────────────────────────────────────────────────────────────────────────────────────────────────────────
type Look = { body: string; head: string; rim: string; lid: string; dir: 1 | -1 };
const A_LOOK: Look = { body: "#3b3a39", head: "#444342", rim: "#8a857c", lid: "#444342", dir: 1 };
const B_LOOK: Look = { body: "#09090a", head: "#0b0b0c", rim: "#3b3833", lid: "#0b0b0c", dir: -1 };

const limb = (pts: [number, number][]) => `M ${pts.map((p) => p.join(" ")).join(" L ")}`;

type Pose = {
  breathe: number; // -1..1
  headTilt: number; // degrees
  headDy: number;
  armRaise: number; // A's open hand: 0 hanging → 1 offered
  slump: number; // 0..1 shoulders drop
};

const Shadow: React.FC<{ x: number; dir: 1 | -1 }> = ({ x, dir }) => {
  const away = -dir; // shadows fall away from the lamp, toward the frame edge
  return (
    <g filter="url(#dlSoft)" opacity={0.75}>
      <ellipse cx={x} cy={GROUND + 6} rx={92} ry={18} fill="#000" />
      <polygon points={`${x - 40},${GROUND + 4} ${x + 40},${GROUND + 4} ${x + away * 260 + 60},${H - 220} ${x + away * 260 - 70},${H - 220}`} fill="#000" opacity={0.6} />
    </g>
  );
};

const Body: React.FC<{ x: number; look: Look; pose: Pose; who: "A" | "B" }> = ({ x, look, pose, who }) => {
  const d = look.dir;
  const by = pose.breathe * 2.5 + pose.slump * 10;
  const neck: [number, number] = [x + d * 6, 800 + by];
  const hip: [number, number] = [x - d * 4, 1085];
  const shoulderF: [number, number] = [x + d * 26, 852 + by * 1.2];
  const shoulderB: [number, number] = [x - d * 22, 856 + by * 1.2];
  // the back arm hangs, the front arm offers an open palm (A) or hangs relaxed (B)
  const backHand: [number, number] = [x - d * 44, 1110 + pose.slump * 6];
  const r = pose.armRaise;
  const frontElbow: [number, number] = who === "A" ? [x + d * (70 + 34 * r), 985 - 36 * r + by] : [x + d * 40, 990 + by];
  const frontHand: [number, number] = who === "A" ? [x + d * (98 + 92 * r), 1102 - 160 * r + by] : [x + d * 50, 1112 + by];
  const kneeL: [number, number] = [x - 28, 1255];
  const kneeR: [number, number] = [x + 26, 1255];
  const stroke = { stroke: look.body, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  return (
    <g>
      {/* legs */}
      <path d={limb([[hip[0] - 16, hip[1]], kneeL, [x - 34, GROUND - 14]])} {...stroke} strokeWidth={48} />
      <path d={limb([[hip[0] + 16, hip[1]], kneeR, [x + 30, GROUND - 14]])} {...stroke} strokeWidth={48} />
      <ellipse cx={x - 40 + d * 6} cy={GROUND - 6} rx={34} ry={14} fill={look.body} />
      <ellipse cx={x + 36 + d * 6} cy={GROUND - 6} rx={34} ry={14} fill={look.body} />
      {/* torso */}
      <path d={limb([neck, [x + d * 2, 950 + by * 0.6], hip])} {...stroke} strokeWidth={96} />
      {/* back arm */}
      <path d={limb([shoulderB, [x - d * 40, 985 + by], backHand])} {...stroke} strokeWidth={40} />
      <circle cx={backHand[0]} cy={backHand[1] + 8} r={22} fill={look.body} />
      {/* front arm + hand */}
      <path d={limb([shoulderF, frontElbow, frontHand])} {...stroke} strokeWidth={40} />
      {who === "A" ? (
        <g transform={`translate(${frontHand[0]} ${frontHand[1]}) rotate(${d * (-18 + 26 * (1 - r))})`}>
          {/* an open, upturned palm with short fingers */}
          <ellipse cx={d * 22} cy={-4} rx={34} ry={14} fill={look.body} />
          {[0, 1, 2, 3].map((i) => (
            <path key={i} d={`M ${d * (30 + i * 8)} ${-8 + i * 3} q ${d * 18} ${-8 - i * 1.5} ${d * 30} ${-2 + i * 2}`} stroke={look.body} strokeWidth={12} strokeLinecap="round" fill="none" />
          ))}
          <path d={`M ${d * 6} -14 q ${d * 4} -20 ${d * 22} -26`} stroke={look.body} strokeWidth={12} strokeLinecap="round" fill="none" />
          <path d={`M ${d * 4} -2 Q ${d * 30} 8 ${d * 58} -6`} stroke="#6a6762" strokeWidth={2} fill="none" opacity={0.5} />
        </g>
      ) : (
        <circle cx={frontHand[0]} cy={frontHand[1] + 8} r={22} fill={look.body} />
      )}
    </g>
  );
};

type Face = {
  mouth: number; // 0..1 open
  smile: number; // -1 frown … 1 smile (closed-mouth shape)
  brow: number; // 0 calm … 1 worried (inner ends up)
  knit: number; // 0 … 1 frustrated (inner ends down)
  lookX: number; // pupils, -1..1 (screen x)
  lookY: number;
  blink: number;
  lid: number; // resting upper-lid cover 0..1 (B: half-lidded)
  joy: number; // eyes curve into a smile (lower lids up)
  glisten: number; // wet eyes
};

const Head: React.FC<{ x: number; look: Look; pose: Pose; face: Face; who: "A" | "B"; y0?: number }> = ({ x, look, pose, face, who, y0 = HEAD_Y }) => {
  const d = look.dir;
  const cx = x + d * 8;
  const cy = y0 + pose.breathe * 2.5 + pose.slump * 12 + pose.headDy;
  const eyeRx = who === "A" ? 31 : 29;
  const eyeRy = who === "A" ? 37 : 33;
  const eyes: [number, number][] = [[cx + d * 4, cy - 18], [cx + d * 70, cy - 20]];
  const white = who === "A" ? "#efebe4" : "#d9d4cb";
  const cover = clamp(Math.max(face.lid, face.blink));
  const mx = cx + d * 44;
  const my = cy + 52;
  const open = face.mouth;
  return (
    <g transform={`rotate(${pose.headTilt} ${cx} ${cy + 60})`}>
      <circle cx={cx} cy={cy} r={HEAD_R} fill={look.head} />
      {/* lamp light on the crown */}
      <path d={`M ${cx - 78} ${cy - 80} A ${HEAD_R} ${HEAD_R} 0 0 1 ${cx + 78} ${cy - 80}`} stroke={look.rim} strokeWidth={5} fill="none" opacity={0.45} strokeLinecap="round" />
      {eyes.map(([ex, ey], i) => {
        const id = `dlEye${who}${i}`;
        const px = ex + face.lookX * 11;
        const py = ey + face.lookY * 10;
        const lidY = ey - eyeRy + 2 * eyeRy * cover; // the upper lid's lower edge
        const lowY = ey + eyeRy - 2 * eyeRy * 0.42 * face.joy; // a smile pushes the lower lid up
        return (
          <g key={i}>
            <defs>
              <clipPath id={id}><ellipse cx={ex} cy={ey} rx={eyeRx} ry={eyeRy} /></clipPath>
            </defs>
            <ellipse cx={ex} cy={ey} rx={eyeRx} ry={eyeRy} fill={white} />
            <g clipPath={`url(#${id})`}>
              <circle cx={px} cy={py} r={who === "A" ? 15 : 14} fill="#141414" />
              <circle cx={px + 5} cy={py - 6} r={4.5} fill="#ffffff" opacity={0.9} />
              {face.glisten > 0 && <ellipse cx={ex} cy={ey + eyeRy - 6} rx={eyeRx - 4} ry={7} fill="#cfe6ff" opacity={0.55 * face.glisten} />}
              {/* upper lid (half-lidded calm on B, blinks on both) */}
              <rect x={ex - eyeRx - 2} y={ey - eyeRy - 2} width={2 * eyeRx + 4} height={lidY - (ey - eyeRy) + 2} fill={look.lid} />
              {cover > 0.05 && cover < 0.97 && <line x1={ex - eyeRx} y1={lidY} x2={ex + eyeRx} y2={lidY} stroke={who === "A" ? "#2b2a29" : "#000"} strokeWidth={4} />}
              {/* lower lid for the gentle smile at the end */}
              {face.joy > 0.01 && <path d={`M ${ex - eyeRx - 2} ${ey + eyeRy + 2} L ${ex - eyeRx - 2} ${lowY} Q ${ex} ${lowY - 16 * face.joy} ${ex + eyeRx + 2} ${lowY} L ${ex + eyeRx + 2} ${ey + eyeRy + 2} Z`} fill={look.lid} />}
            </g>
            {/* brows: worried = inner ends up, knit = inner ends down */}
            {(() => {
              const inner = i === 0 ? 1 : -1; // which end points toward the nose (screen x)
              const lift = 12 * face.brow - 10 * face.knit;
              const bx0 = ex - eyeRx + 2, bx1 = ex + eyeRx - 2;
              const innerIsRight = (inner === 1) === (d === 1);
              const yIn = ey - eyeRy - 12 - lift;
              const yOut = ey - eyeRy - 10 + 4 * face.brow;
              const [y0, y1] = innerIsRight ? [yOut, yIn] : [yIn, yOut];
              const browColor = who === "A" ? "#1d1c1b" : "#2c2a27";
              return <path d={`M ${bx0} ${y0} Q ${(bx0 + bx1) / 2} ${Math.min(y0, y1) - 7} ${bx1} ${y1}`} stroke={browColor} strokeWidth={8} strokeLinecap="round" fill="none" />;
            })()}
          </g>
        );
      })}
      {/* mouth: a closed curve (smile / frown) that opens into a dark oval while speaking */}
      {open > 0.04 ? (
        <g>
          <ellipse cx={mx} cy={my + 4} rx={13 + 6 * open} ry={4 + 15 * open} fill={who === "A" ? "#1c1b1a" : "#2d2b29"} />
          {who === "A" && open > 0.35 && <ellipse cx={mx} cy={my + 4 + 9 * open} rx={7 + 3 * open} ry={3 + 3 * open} fill="#5c3c3c" opacity={0.7} />}
        </g>
      ) : (
        <path d={`M ${mx - 17} ${my + 2 - 4 * face.smile} Q ${mx} ${my + 2 + 10 * face.smile} ${mx + 17} ${my + 2 - 4 * face.smile}`} stroke={who === "A" ? "#1c1b1a" : "#2d2b29"} strokeWidth={6} strokeLinecap="round" fill="none" />
      )}
    </g>
  );
};

// a tear on A: wells along the lower lid, then rolls down the cheek and falls, leaving a faint wet trail
const Tear: React.FC<{ x: number; y: number; t: number; start: number }> = ({ x, y, t, start }) => {
  const well = clamp((t - start) / 0.6);
  const roll = clamp((t - start - 0.6) / 3.2);
  if (t < start || t > start + 7) return null;
  const fade = 1 - clamp((t - start - 5.2) / 1.8);
  const k = 1 - Math.pow(1 - roll, 2.2);
  const ty = y + 8 + 96 * k;
  const tx = x + 14 * k;
  const fall = clamp((roll - 0.88) / 0.12);
  return (
    <g opacity={fade}>
      <ellipse cx={x} cy={y} rx={22} ry={5 + 2 * well} fill="#d9ecff" opacity={0.75 * well * (1 - roll * 0.6)} />
      {roll > 0 && <path d={`M ${x} ${y + 4} Q ${x + 4} ${(y + ty) / 2} ${tx} ${ty - 8}`} stroke="#cfe6ff" strokeWidth={4} strokeLinecap="round" fill="none" opacity={0.4} />}
      {roll > 0 && (
        <g transform={`translate(${tx} ${ty + 30 * fall})`} opacity={1 - fall}>
          <path d="M 0 -16 C 7 -6 10 2 10 7 A 10 10 0 0 1 -10 7 C -10 2 -7 -6 0 -16 Z" fill="#dff0ff" />
          <ellipse cx={-3} cy={4} rx={3} ry={4} fill="#ffffff" opacity={0.9} />
        </g>
      )}
    </g>
  );
};

// ── subtitles: word-by-word, white over dim grey, a few warm accents, centred between the figures ────────────────────
const accentWord = (r: RaceSpec, w: string) => (r.accent ?? []).includes(w.toLowerCase().replace(/[^a-z']/g, ""));

type Phrase = { line: Line; from: number; words: { text: string; at: number }[] };
const MAX_CHARS = 34; // ≤ three lines in the 350 px box between the figures
type Word = { text: string; at: number };
const width = (ws: { text: string }[]) => ws.reduce((n, w) => n + w.text.length + 1, -1);
// a phrase should not end on a word that leans into the next one ("...feel like / a burden")
const WEAK = new Set("a an the to of and or their your my his how one two three four ten too when be for with in on that i i'll what who never can you we they he she someone".split(" "));
// ...nor right before a word that hangs off the previous one ("light / up", "can / be"); a break before a joining word reads well
const CLINGS = new Set("up down out off away over back be it here else mom ten".split(" "));
const OPENS = new Set("can could would should just to in about with for when and but that who what until on at from over under through was were is are will".split(" "));
const bare = (w: string) => w.toLowerCase().replace(/[^a-z']/g, "");
// split one sentence into k chunks (≤ MAX_CHARS each) as evenly as possible, preferring breaks
// after commas and never after a weak word or leaving a one-word chunk; null when k is too few
function split(ws: Word[], k: number): Word[][] | null {
  const n = ws.length;
  const target = width(ws) / k;
  const cost = (i: number, j: number) => {
    const c = ws.slice(i, j);
    const len = width(c);
    if (len > MAX_CHARS) return Infinity;
    let p = (len - target) ** 2;
    if (j < n) {
      const end = c[c.length - 1].text;
      if (WEAK.has(bare(end))) p += 250;
      if (end.endsWith(",")) p -= 60;
      if (j - i === 1) p += 200;
      const next = bare(ws[j].text);
      if (CLINGS.has(next)) p += 150;
      if (OPENS.has(next)) p -= 40;
    }
    return p;
  };
  const dp = Array.from({ length: k + 1 }, () => new Array<number>(n + 1).fill(Infinity));
  const back = Array.from({ length: k + 1 }, () => new Array<number>(n + 1).fill(-1));
  dp[0][0] = 0;
  for (let m = 1; m <= k; m++)
    for (let j = 1; j <= n; j++)
      for (let i = m - 1; i < j; i++) {
        const c = dp[m - 1][i] + cost(i, j);
        if (c < dp[m][j]) { dp[m][j] = c; back[m][j] = i; }
      }
  if (!Number.isFinite(dp[k][n])) return null;
  const out: Word[][] = [];
  for (let m = k, j = n; m > 0; m--) { const i = back[m][j]; out.unshift(ws.slice(i, j)); j = i; }
  return out;
}

function balance(ws: Word[]): Word[][] {
  if (width(ws) <= MAX_CHARS) return [ws];
  for (let k = Math.ceil(width(ws) / MAX_CHARS); k <= ws.length; k++) {
    const r = split(ws, k);
    if (r) return r;
  }
  return ws.map((w) => [w]);
}

// each line → sentences (a very short one joins the next: "You. Only you.") → balanced phrases
const PHRASES = new WeakMap<RaceSpec, Phrase[]>();
function phrases(r: RaceSpec): Phrase[] {
  const memo = PHRASES.get(r);
  if (memo) return memo;
  const out: Phrase[] = [];
  for (const l of lines(r)) {
    // Stage 2.5 (owner, Dec 21 2026): a line may show a caption_text that differs from its spoken tts_text ("do not" spoken,
    // "don't" shown); scripts/dark-lamp-fixture.py times each caption word from the spoken words (caption_words)
    const ws: Word[] = l.caption && l.caption_words
      ? l.caption_words.map(([text, s]) => ({ text, at: l.at + s }))
      : l.text!.split(/\s+/).map((text, i) => ({ text, at: l.at + l.words![i][1] }));
    const sentences: Word[][] = [];
    let cur: Word[] = [];
    for (const w of ws) {
      cur.push(w);
      if (/[.?!]$/.test(w.text)) { sentences.push(cur); cur = []; }
    }
    if (cur.length) sentences.push(cur);
    for (let i = 0; i < sentences.length; i++) {
      let sn = sentences[i];
      while (width(sn) <= 7 && i + 1 < sentences.length && width([...sn, ...sentences[i + 1]]) <= MAX_CHARS) sn = [...sn, ...sentences[++i]];
      for (const ph of balance(sn)) out.push({ line: l, from: ph[0].at, words: ph });
    }
  }
  PHRASES.set(r, out);
  return out;
}

type Box = { left: number; top: number; width: number; size: number };
const LAMP_BOX: Box = { left: 540 - 175, top: 1000, width: 350, size: 50 };

const Subtitle: React.FC<{ r: RaceSpec; t: number; box?: Box }> = ({ r, t, box = LAMP_BOX }) => {
  const all = phrases(r);
  // frame 0 already shows the first phrase (dim until its words are spoken): the stakes read with the sound off
  const i = all.findIndex((p, k) => (k === 0 || t >= p.from - 0.05) && (k === all.length - 1 || t < all[k + 1].from - 0.05));
  if (i < 0) return null;
  const p = all[i];
  const l = p.line;
  const isLast = i === all.length - 1 || all[i + 1].line !== l;
  if (isLast && t > l.at + l.dur + 0.6) return null; // the line's last phrase lingers briefly into the pause, then clears
  const appear = i === 0 ? 1 : clamp((t - p.from + 0.05) / 0.12);
  return (
    <div style={{ position: "absolute", left: box.left, top: box.top, width: box.width, display: "flex", flexWrap: "wrap", justifyContent: "center", alignContent: "flex-start", columnGap: "0.26em", rowGap: 4, fontFamily: sans, fontWeight: 800, fontSize: box.size, lineHeight: 1.12, textAlign: "center", opacity: appear, transform: `translateY(${(1 - appear) * 6}px)` }}>
      {p.words.map((w, k) => {
        const on = t >= w.at - 0.02;
        const color = on ? (accentWord(r, w.text) ? "#f6c978" : "#ffffff") : "rgba(150,150,150,0.55)";
        return <span key={k} style={{ color, textShadow: "0 2px 10px rgba(0,0,0,0.85), 0 0 2px rgba(0,0,0,0.9)" }}>{w.text}</span>;
      })}
    </div>
  );
};

// ── the scene ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const Scene: React.FC<{ race: RaceSpec }> = ({ race: r }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const at = (l: Line | undefined, off = 0) => (l ? l.at + off : 1e9);
  const end = (l: Line | undefined, off = 0) => (l ? l.at + l.dur + off : 1e9);
  const any = (act: string, f: (l: Line) => number) => cued(r, act).reduce((m, l) => Math.max(m, f(l)), 0);
  const all = lines(r);
  const next = (l: Line, act: string) => all.slice(all.indexOf(l) + 1).find((n) => n.acts?.includes(act));
  const tears = cued(r, "tear");
  const last = cued(r, "relief")[0];

  const breatheA = Math.sin((t / 4.1) * 2 * Math.PI);
  const breatheB = Math.sin((t / 4.9) * 2 * Math.PI + 1.3);
  // sad from a "sad" line until the next "calm" line (a calm line that is also the relief beat ends it as the smile arrives)
  const stopOf = (l: Line) => {
    const c = next(l, "calm");
    return !c ? end(l, 6) : c.acts!.includes("relief") ? at(c, 1.5) : end(c, 1.2);
  };
  const sad = any("sad", (l) => win(t, at(l, 0.2), stopOf(l), 0.8));
  const lower = (l: Line) => win(t, at(l, 2.5), at(next(l, "raise"), -0.2), 2.2);
  const lookWin = any("lookdown", (l) => win(t, at(l, 0.1), end(l, 0.5), 0.3));
  const slump = Math.max(any("sigh", (l) => win(t, at(l, -0.3), end(l, 0.4), 0.5) * 0.7), sad * 0.6, any("lower", (l) => win(t, at(l, 4), end(l, 0.2), 1.5) * 0.4));
  // A's open hand: offered from frame 0, lowers while B explains at length, offered again on the next question
  const armRaise = 1 - 0.75 * any("lower", lower) - 0.5 * any("lookdown", (l) => win(t, at(l, -0.2), end(l, 0.6), 0.5));
  const relief = last ? ease((t - at(last, 1.0)) / 1.4) : 0;
  const protest = any("protest", (l) => win(t, at(l, 0), end(l, 0.3), 0.3));

  const aTalk = speaking(r, "A", t);
  const bTalk = speaking(r, "B", t);
  const aPose: Pose = { breathe: breatheA, headTilt: 4 + 3 * sad + (aTalk ? 1.2 * Math.sin(t * 2.3) : 0) - 2 * relief, headDy: 6 * sad, armRaise, slump };
  const bPose: Pose = { breathe: breatheB, headTilt: -3 + (bTalk ? -1.2 * Math.sin(t * 1.9) : 0) - 2 * relief, headDy: 0, armRaise: 0, slump: 0 };

  const lookDown = lookWin + sad * 0.35;
  const aFace: Face = {
    mouth: mouth(r, "A", t),
    smile: -0.35 + 0.6 * any("smile", (l) => win(t, at(l, -0.1), end(l, 0.4), 0.2)) + 0.85 * relief,
    brow: clamp(0.75 + 0.25 * sad - 0.55 * protest - 0.45 * relief),
    knit: protest,
    lookX: 0.75 - 0.4 * lookDown,
    lookY: -0.25 + 1.0 * lookDown - 0.3 * any("lookup", (l) => win(t, at(l, -0.2), end(l, 0.6), 0.3)),
    blink: blink(t, 0.3),
    lid: 0.06 + 0.16 * sad,
    joy: 0.35 * relief,
    glisten: Math.max(sad, any("tear", (l) => win(t, at(l, 0), stopOf(l) + 0.5, 0.6))),
  };
  const bFace: Face = {
    mouth: mouth(r, "B", t),
    smile: 0.1 + 0.7 * relief,
    brow: 0.15 + 0.25 * sad - 0.1 * relief,
    knit: 0,
    lookX: -0.7,
    lookY: 0.1,
    blink: blink(t, 1.1),
    lid: 0.44 - 0.12 * relief,
    joy: 0.75 * relief,
    glisten: 0,
  };
  if (r.set === "option7") {
    return <Option7 r={r} t={t} aPose={aPose} bPose={bPose} aFace={aFace} bFace={bFace} raise={clamp(armRaise) * (1 - 0.6 * lookWin) + 0.3 * protest} sad={sad} tears={tears} />;
  }
  const aHeadY = HEAD_Y + breatheA * 2.5 + slump * 12 + 6 * sad;
  const aEyeX = A_X + 8 + 70; // the eye nearer to the viewer's right = A's far eye (tear side)
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, overflow: "hidden", background: "#0b0b0a" }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0 }}>
        <Room t={t} />
        <Shadow x={A_X} dir={1} />
        <Shadow x={B_X} dir={-1} />
        <Body x={A_X} look={A_LOOK} pose={aPose} who="A" />
        <Body x={B_X} look={B_LOOK} pose={bPose} who="B" />
        <Head x={A_X} look={A_LOOK} pose={aPose} face={aFace} who="A" />
        <Head x={B_X} look={B_LOOK} pose={bPose} face={bFace} who="B" />
        <g transform={`rotate(${aPose.headTilt} ${A_X + 8} ${aHeadY + 60})`}>
          {tears.map((l, k) => <Tear key={k} x={aEyeX + 16} y={aHeadY - 20 + 37 - 4} t={t} start={l.at + (k === 0 ? 0.3 : 0.6)} />)}
        </g>
        <Lamp t={t} />
        <rect x={0} y={0} width={W} height={H} fill="url(#dlVignette)" />
      </svg>
      <Subtitle r={r} t={t} />
    </div>
  );
};

// ── Option 7: seated side-on across the desk (owner mandate, Dec 21 2026, 2:46–2:50 PM PKT) ────────────────────────────
// Both figures sit at the desk ends, drawn at S7 around their chair feet. The one beside the plain mug (race.cup) takes 1–5
// natural sips (race.sips, placed by scripts/dark-lamp-fixture.py inside the OTHER figure's lines), each with a soft sip and a
// mug-down knock under the voice. The speaker's front hand rises into a small gesture while they talk (A: the open palm).
const S7 = 0.95;
const SEAT_X = { A: 280, B: 800 };
const HEAD7 = 795; // unscaled seated head centre (neck 905)
const FIG_FLOOR = 1330; // the figures' unscaled floor (chair and feet), drawn at FLOOR7 on screen
const L1 = 118, L2 = 124; // upper arm, forearm
export const SIP = { dur: 2.4, reach: 0.35, lift: 0.6, drinkFrom: 0.95, lowerFrom: 1.65, lower: 0.5, release: 2.15, sound: 0.98, set: 2.12 };

type P2 = [number, number];
const lerp2 = (a: P2, b: P2, k: number): P2 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const rot = ([x, y]: P2, deg: number): P2 => { const a = (deg * Math.PI) / 180; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; };
// two-bone IK: the elbow for a shoulder → hand reach, bent toward `bend` (±1)
function elbowOf(s: P2, h: P2, bend: number): P2 {
  const dx = h[0] - s[0], dy = h[1] - s[1];
  const raw = Math.hypot(dx, dy) || 1;
  const d = clamp(raw, Math.abs(L1 - L2) + 1, L1 + L2 - 1);
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
  const hh = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const ux = dx / raw, uy = dy / raw;
  return [s[0] + ux * a - uy * hh * bend, s[1] + uy * a + ux * hh * bend];
}

// where a sip stands at time t: grip (hand on the mug), lift (mug at the lips), drink (the sip itself)
export function sipAt(r: RaceSpec, t: number) {
  for (const s of r.sips ?? []) {
    const u = t - s;
    if (u < 0 || u > SIP.dur) continue;
    const grip = ease(u / SIP.reach) * (1 - ease((u - SIP.release) / (SIP.dur - SIP.release)));
    const lift = ease((u - SIP.reach) / SIP.lift) * (1 - ease((u - SIP.lowerFrom) / SIP.lower));
    const drink = win(u, SIP.drinkFrom, SIP.lowerFrom, 0.15);
    return { grip, lift, drink };
  }
  return { grip: 0, lift: 0, drink: 0 };
}

const Mug: React.FC<{ c: P2; deg: number; d: 1 | -1; steam: number; t: number }> = ({ c, deg, d, steam, t }) => (
  <g>
    {steam > 0.01 && [0, 1].map((i) => {
      const ph = (t * 0.35 + i * 0.5) % 1;
      return <path key={i} d={`M ${c[0] - 8 + i * 14} ${c[1] - 36 - 40 * ph} q ${10 * Math.sin(t + i)} -14 0 -28 q -10 -12 2 -24`} stroke="#f3ece0" strokeWidth={5} strokeLinecap="round" fill="none" opacity={steam * 0.16 * Math.sin(Math.PI * ph)} />;
    })}
    <g transform={`translate(${c[0]} ${c[1]}) rotate(${deg})`}>
      <path d={`M ${d * 27} -18 q ${d * 24} 2 ${d * 22} 18 q ${-d * 1} 14 ${-d * 22} 14`} stroke="#d9d1c1" strokeWidth={8} fill="none" strokeLinecap="round" />
      <rect x={-27} y={-31} width={54} height={62} rx={7} fill="#e9e3d6" />
      <rect x={d === 1 ? 6 : -27} y={-31} width={21} height={62} rx={6} fill="#b9b1a2" opacity={0.55} />
      <ellipse cx={0} cy={-31} rx={27} ry={6} fill="#cfc7b7" />
      <ellipse cx={0} cy={-30} rx={22} ry={4} fill="#4b3424" />
    </g>
  </g>
);

const Option7: React.FC<{ r: RaceSpec; t: number; aPose: Pose; bPose: Pose; aFace: Face; bFace: Face; raise: number; sad: number; tears: Line[] }> = ({ r, t, aPose, bPose, aFace, bFace, raise, sad, tears }) => {
  const cup = r.cup ?? "A";
  const sip = sipAt(r, t);
  const talk = (who: "A" | "B") => lines(r).reduce((m, l) => (l.speaker === who ? Math.max(m, win(t, l.at - 0.15, l.at + l.dur + 0.1, 0.3)) : m), 0);
  // Opt-in shadow reveal. Both wrists follow the same local arc about
  // opposite shoulders. The smaller second lift answers the first.
  const cue = lines(r).find(l => l.acts?.includes("mirrorPalm"));
  const beat = cue ? t - cue.at : -10;
  const mirror = win(beat, -0.65, 3.42, 0.45);
  const lift = win(beat, -0.2, 1.05, 0.55) + 0.84 * win(beat, 1.78, 2.85, 0.48);
  const fig = (who: "A" | "B") => {
    const look = who === "A" ? A_LOOK : B_LOOK;
    const pose0 = who === "A" ? aPose : bPose;
    const face0 = who === "A" ? aFace : bFace;
    const d = look.dir;
    const x = SEAT_X[who];
    const holds = cup === who;
    const s = holds ? sip : { grip: 0, lift: 0, drink: 0 };
    const pose: Pose = { ...pose0, headTilt: pose0.headTilt - d * 6 * s.drink - d * 2 * s.lift };
    const face: Face = { ...face0, lid: Math.max(face0.lid, 0.55 * s.drink), lookY: face0.lookY - 0.3 * s.lift };
    const by = pose.breathe * 2.5 + pose.slump * 10;
    const neck: P2 = [x + d * 16, 905 + by];
    const hip: P2 = [x - d * 18, 1128];
    const shoulderF: P2 = [x + d * 22, 948 + by * 1.2];
    const shoulderB: P2 = [x - d * 4, 952 + by * 1.2];
    // the front hand: resting on the desk, gesturing while this figure talks, or lifting the mug
    const g = who === "A" ? clamp(talk("A") * raise) : 0.6 * talk("B");
    const rest: P2 = [x + d * 200, 1009];
    const gest: P2 = who === "A" ? [x + d * 215, 930] : [x + d * 200, 975 + 6 * Math.sin(t * 2.1)];
    const cupRest: P2 = [x + d * 240, 1004];
    const gripRest: P2 = [cupRest[0] - d * 27, cupRest[1] + 6];
    const tilt = -d * (46 + 8 * s.drink);
    const rimOff = rot([0, -31], tilt);
    const cupSip: P2 = [x + d * 60 - rimOff[0], HEAD7 + 46 - rimOff[1]];
    const gripOff = rot([-d * 27, 6], tilt);
    const handSip: P2 = [cupSip[0] + gripOff[0], cupSip[1] + gripOff[1]];
    let hand: P2 = lerp2(rest, gest, ease(g));
    if (mirror > 0) {
      const wrist: P2 = [x + d * (182 - 36 * lift), 995 - 172 * lift];
      hand = lerp2(hand, wrist, mirror);
    }
    const palm = (who === "A" ? g : 0) * (1 - mirror) + lift;
    if (holds) hand = s.lift > 0 ? lerp2(gripRest, handSip, s.lift) : lerp2(hand, gripRest, s.grip);
    const cupC: P2 = holds ? lerp2(cupRest, cupSip, s.lift) : cupRest;
    const elbowF = elbowOf(shoulderF, hand, d);
    const backHand: P2 = [x + d * 96, 1116];
    const elbowB = elbowOf(shoulderB, backHand, d);
    const stroke = { stroke: look.body, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
    const chair = "#1b1a1a";
    const scale = `translate(${x * (1 - S7)} ${FLOOR7 - FIG_FLOOR * S7}) scale(${S7})`;
    const back = (
      <g transform={scale}>
        {/* chair: seat, back post with a top rail, two legs */}
        <rect x={Math.min(x - d * 82, x + d * 56)} y={1146} width={138} height={18} rx={4} fill={chair} />
        <rect x={x - d * 82 - 8} y={898} width={16} height={FIG_FLOOR - 898} rx={4} fill={chair} />
        <rect x={x - d * 82 - 12} y={892} width={24} height={60} rx={6} fill={chair} />
        <rect x={x + d * 48 - 7} y={1160} width={14} height={FIG_FLOOR - 1160} fill={chair} />
        <rect x={x - d * 82 - 8} y={898} width={4} height={FIG_FLOOR - 898} fill="#5a524a" opacity={0.35} />
        {/* far leg, near leg */}
        <path d={limb([[hip[0] + d * 8, hip[1] - 4], [x + d * 138, 1138], [x + d * 142, 1306]])} {...stroke} stroke={look.dir === 1 ? "#2f2e2d" : "#050505"} strokeWidth={46} />
        <ellipse cx={x + d * 156} cy={1314} rx={32} ry={13} fill={look.dir === 1 ? "#2f2e2d" : "#050505"} />
        <path d={limb([hip, [x + d * 152, 1148], [x + d * 156, 1310]])} {...stroke} strokeWidth={48} />
        <ellipse cx={x + d * 172} cy={1318} rx={34} ry={14} fill={look.body} />
        {/* far arm resting on the thigh, then the torso over it */}
        <path d={limb([shoulderB, elbowB, backHand])} {...stroke} stroke={look.dir === 1 ? "#2f2e2d" : "#050505"} strokeWidth={38} />
        <path d={limb([neck, [x + d * 4, 1012 + by * 0.6], hip])} {...stroke} strokeWidth={96} />
      </g>
    );
    const aHeadY = HEAD7 + pose.breathe * 2.5 + pose.slump * 12 + (who === "A" ? 6 * sad : 0);
    const front = (
      <g transform={scale}>
        <Head x={x} look={look} pose={pose} face={face} who={who} y0={HEAD7} />
        {who === "A" && (
          <g transform={`rotate(${pose.headTilt} ${x + 8} ${aHeadY + 60})`}>
            {tears.map((l, k) => <Tear key={k} x={x + 8 + 70 + 16} y={aHeadY - 20 + 33} t={t} start={l.at + (k === 0 ? 0.3 : 0.6)} />)}
          </g>
        )}
        {holds && <Mug c={cupC} deg={tilt * s.lift} d={d} steam={1 - s.lift} t={t} />}
        <path d={limb([shoulderF, elbowF, hand])} {...stroke} strokeWidth={40} />
        {palm > 0.3 && !(holds && s.grip > 0) ? (
          <g transform={`translate(${hand[0]} ${hand[1]}) rotate(${d * (-18 + 26 * (1 - palm) - 52 * lift)})`} opacity={clamp((palm - 0.3) / 0.25)}>
            <ellipse cx={d * 22} cy={-4} rx={34} ry={14} fill={look.body} />
            {[0, 1, 2, 3].map((i) => (
              <path key={i} d={`M ${d * (30 + i * 8)} ${-8 + i * 3} q ${d * 18} ${-8 - i * 1.5} ${d * 30} ${-2 + i * 2}`} stroke={look.body} strokeWidth={12} strokeLinecap="round" fill="none" />
            ))}
            <path d={`M ${d * 6} -14 q ${d * 4} -20 ${d * 22} -26`} stroke={look.body} strokeWidth={12} strokeLinecap="round" fill="none" />
          </g>
        ) : null}
        <circle cx={hand[0]} cy={hand[1] + 4} r={22} fill={look.body} />
      </g>
    );
    return { back, front };
  };
  const A = fig("A");
  const B = fig("B");
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, overflow: "hidden", background: "#0b0a09" }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0 }}>
        <BasementDefs t={t} />
        <BasementRoom t={t} />
        <ellipse cx={540} cy={FLOOR7 + 6} rx={420} ry={24} fill="#000" opacity={0.55} filter="url(#b7Soft)" />
        {A.back}
        {B.back}
        <Desk />
        <Folder x={cup === "A" ? 568 : 404} />
        <BasementLight />
        {A.front}
        {B.front}
        <Pendant t={t} />
        <rect x={0} y={0} width={W} height={H} fill="url(#b7Vignette)" />
      </svg>
      <Subtitle r={r} t={t} box={{ left: 130, top: 1440, width: 820, size: 54 }} />
    </div>
  );
};

// the lamp room has no contact SFX (only the two voices over the piano); Option 7 adds a soft sip + mug-down per sip
function contacts(r: RaceSpec): Sfx[] {
  if (r.set !== "option7") return [];
  return (r.sips ?? []).flatMap((s) => [
    { name: "sip", at: fr(s + SIP.sound), volume: 0.3 },
    { name: "mug-down", at: fr(s + SIP.set), volume: 0.22 },
  ]);
}

export const darkLamp: LayoutKit = {
  Scene,
  ownHud: true,
  pos: () => ({ x: 540, y: STAGE_MID }),
  wide: () => ({ x: 540, y: STAGE_MID }),
  impacts: () => [],
  sfx: contacts,
};
