import React from "react";
import { serif, sans } from "../../fonts";
import type { Sfx } from "./kit";
import type { RaceSpec } from "./spec";
import { fr } from "./spec";

// "alone" set (#8 cg-losing-someone-claude, Gemini dispatch Dec 22 2026, 3:57 PM PKT): a 1-to-1 adaptation of a silent,
// one-figure grief montage (62.6 s). One fixed wide shot of one small night room: a bed (left) under a framed "CoachFlow"
// print, a nightstand lamp, a table with an untouched bowl (right, front) and a window with the moon. The hero moves between
// the bed, the table and the window through short lamp-out dips where the reference cuts to black; the photo of the two of
// them and their old chat open as a phone card over the room (no zoom, no cuts). The reference's on-screen lines are the
// hero's inner voice (speaker A) and the loved one's old message (speaker B, from the phone), shown in the HUD band and the
// chat bubbles; the hero's mouth never moves. The room drains of colour on "Nothing has color without you." Every time here
// is a reference timecode (seconds); the spoken lines come from race.voiceover (pinned to the same timecodes).

type Line = NonNullable<RaceSpec["voiceover"]>[number];
type P = [number, number];

const W = 1080;
const H = 1920;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x: number) => { const k = clamp(x); return k * k * (3 - 2 * k); };
const win = (t: number, a: number, b: number, fade = 0.35) => ease((t - a) / fade) * (1 - ease((t - b) / fade));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

// the reference's cuts become lamp-out dips: [start, end] of each dip (the pose changes at the darkest point)
export const DIPS: [number, number][] = [[4.4, 5.0], [9.8, 10.6], [18.4, 19.0], [32.9, 34.1], [45.6, 46.9], [54.1, 55.1]];
// what the hero is doing between the dips (reference beats)
type Beat = "bedAwake" | "table" | "bedPhone" | "tablePhone" | "tableCry" | "bedChat" | "window" | "bedCurl";
const BEATS: [number, Beat][] = [[0, "bedAwake"], [4.7, "table"], [10.2, "bedPhone"], [18.7, "tablePhone"], [25.6, "tableCry"], [33.5, "bedChat"], [46.25, "window"], [54.6, "bedCurl"]];
// phone-card beats
const PHOTO1: [number, number] = [11.9, 15.0]; // the photo of the two of them; 13.3–14.6 closes in on the loved one's smile
const PHOTO2: [number, number] = [20.6, 22.3];
const CHAT: [number, number] = [35.3, 42.9];
const PHONE_DOWN = 23.4; // sets the phone on the table (tap at 24.0)
const CRY = 25.6;
const DRAIN: [number, number] = [47.6, 49.6]; // the colour leaves the room

const beatAt = (t: number): Beat => BEATS.reduce((b, [s, k]) => (t >= s ? k : b), "bedAwake" as Beat);
const beatStart = (t: number) => BEATS.reduce((b, [s]) => (t >= s ? s : b), 0);

function dark(t: number) {
  let d = 0;
  for (const [a, b] of DIPS) d = Math.max(d, win(t, a, b, Math.min(0.35, (b - a) / 2)));
  return d;
}

function blink(t: number, seed: number) {
  const period = 4.3 + seed;
  const ph = (t + seed * 2.1) % period;
  const d = Math.abs(ph - period * 0.55);
  return d < 0.08 ? 1 : d < 0.16 ? 1 - (d - 0.08) / 0.08 : 0;
}

// ── colours (the hero is a soft, warm periwinkle; the loved one in the photo a warm cream) ─────────────────────────────────
const HERO = "#8c93c4";
const HERO_SHADE = "#6f76a6";
const INK = "#1a1b24";
const LOVED = "#f1dfc8";
const WALL = "#2e3247";
const FLOORC = "#3a2f37";
const WOOD = "#6a4636";
const WOOD_D = "#4b3027";

// ── the room ────────────────────────────────────────────────────────────────────────────────────────────────────────────
const FLOOR_Y = 1400;

const Room: React.FC<{ t: number; lamp: number }> = ({ t, lamp }) => {
  const moonGlow = 0.85 + 0.15 * Math.sin(t * 0.6);
  return (
    <g>
      <defs>
        <linearGradient id="alWall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1f2232" />
          <stop offset="1" stopColor={WALL} />
        </linearGradient>
        <linearGradient id="alFloor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={FLOORC} />
          <stop offset="1" stopColor="#231c22" />
        </linearGradient>
        <radialGradient id="alLamp" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd9a0" stopOpacity={0.55} />
          <stop offset="0.5" stopColor="#ffb867" stopOpacity={0.16} />
          <stop offset="1" stopColor="#ffb867" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="alMoon" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff4c8" stopOpacity={0.9} />
          <stop offset="0.35" stopColor="#f3e3a1" stopOpacity={0.25} />
          <stop offset="1" stopColor="#f3e3a1" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="alShaft" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#bcd0ff" stopOpacity={0.14} />
          <stop offset="1" stopColor="#bcd0ff" stopOpacity={0} />
        </linearGradient>
        <clipPath id="alGlass"><rect x={624} y={494} width={292} height={342} rx={6} /></clipPath>
      </defs>
      <rect x={0} y={0} width={W} height={FLOOR_Y} fill="url(#alWall)" />
      <rect x={0} y={FLOOR_Y} width={W} height={H - FLOOR_Y} fill="url(#alFloor)" />
      <line x1={0} y1={FLOOR_Y} x2={W} y2={FLOOR_Y} stroke="#15121a" strokeWidth={6} />
      {/* skirting board */}
      <rect x={0} y={FLOOR_Y - 26} width={W} height={26} fill="#262a3c" />
      {/* floorboards */}
      {[1480, 1580, 1700, 1840].map((y, i) => <line key={i} x1={0} y1={y} x2={W} y2={y} stroke="#2a2229" strokeWidth={3} opacity={0.7} />)}

      {/* the window: night sky, the moon, thin curtains */}
      <rect x={606} y={476} width={328} height={378} rx={10} fill="#4e3427" />
      <g clipPath="url(#alGlass)">
        <rect x={624} y={494} width={292} height={342} fill="#18233a" />
        <circle cx={846} cy={574} r={120} fill="url(#alMoon)" opacity={moonGlow} />
        <circle cx={846} cy={574} r={34} fill="#f7ebbd" />
        <circle cx={858} cy={566} r={8} fill="#e6d79f" opacity={0.6} />
        {/* far rooftops */}
        <path d="M 624 836 L 624 760 L 680 760 L 680 730 L 740 730 L 740 772 L 800 772 L 800 744 L 870 744 L 870 790 L 916 790 L 916 836 Z" fill="#0f1524" />
        {[[650, 778], [760, 786], [828, 762]].map(([x, y], i) => <rect key={i} x={x} y={y} width={10} height={14} fill="#f2c977" opacity={0.55} />)}
      </g>
      <rect x={766} y={494} width={10} height={342} fill="#4e3427" />
      <rect x={624} y={660} width={292} height={10} fill="#4e3427" />
      <rect x={596} y={848} width={348} height={18} rx={4} fill="#5d4030" />
      {/* curtains */}
      <path d={`M 596 460 Q 616 640 ${600 + 6 * Math.sin(t * 0.7)} 900 L 640 900 Q 652 660 650 460 Z`} fill="#6f7b8c" opacity={0.85} />
      <path d={`M 944 460 Q 924 640 ${940 - 6 * Math.sin(t * 0.7 + 1)} 900 L 900 900 Q 888 660 890 460 Z`} fill="#6f7b8c" opacity={0.85} />
      <rect x={580} y={452} width={380} height={12} rx={6} fill="#3d2a22" />
      {/* moonlight falling into the room */}
      <polygon points="624,836 916,836 760,1700 360,1700" fill="url(#alShaft)" />

      {/* the framed CoachFlow print above the bed (owner rule: legible at phone size) */}
      <g>
        <rect x={142} y={612} width={340} height={200} rx={8} fill="#3b2a22" />
        <rect x={158} y={628} width={308} height={168} rx={4} fill="#e9e1d1" />
        <rect x={176} y={646} width={272} height={132} rx={2} fill="#2b3046" />
        <text x={312} y={724} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={46} fill="#f2ead9">CoachFlow</text>
        <line x1={232} y1={748} x2={392} y2={748} stroke="#e7b86a" strokeWidth={4} strokeLinecap="round" />
      </g>

      {/* the bed against the back wall */}
      <rect x={52} y={1056} width={46} height={390} rx={14} fill={WOOD} />
      <rect x={58} y={1064} width={10} height={370} rx={5} fill="#7f5643" opacity={0.6} />
      <rect x={70} y={1290} width={420} height={104} rx={18} fill="#c9c4ba" />
      <rect x={60} y={1386} width={442} height={50} rx={10} fill={WOOD} />
      <rect x={78} y={1434} width={22} height={58} fill={WOOD_D} />
      <rect x={460} y={1434} width={22} height={58} fill={WOOD_D} />

      {/* nightstand + lamp */}
      <rect x={512} y={1232} width={92} height={196} rx={8} fill={WOOD} />
      <rect x={512} y={1232} width={92} height={14} rx={6} fill="#7d5544" />
      <rect x={526} y={1300} width={64} height={8} rx={4} fill={WOOD_D} />
      <circle cx={558} cy={1180} r={170 + 6 * Math.sin(t * 1.3)} fill="url(#alLamp)" opacity={lamp} />
      <rect x={552} y={1172} width={12} height={62} fill="#b79a6c" />
      <ellipse cx={558} cy={1232} rx={30} ry={7} fill="#8f7550" />
      <path d="M 524 1176 L 592 1176 L 580 1118 L 536 1118 Z" fill="#f0cf96" opacity={0.6 + 0.4 * lamp} />

      {/* the table (nearer the camera, right) */}
      <rect x={640} y={1330} width={24} height={330} fill={WOOD_D} />
      <rect x={982} y={1330} width={24} height={330} fill={WOOD_D} />
    </g>
  );
};

// the table top is drawn after the seated figure so it hides the hips
const TableTop: React.FC = () => (
  <g>
    <polygon points="642,1268 1004,1268 1024,1312 622,1312" fill="#7a5241" />
    <rect x={622} y={1312} width={402} height={24} rx={4} fill={WOOD} />
    <rect x={634} y={1336} width={378} height={14} fill={WOOD_D} />
  </g>
);

const Bowl: React.FC<{ t: number }> = ({ t }) => (
  <g transform="translate(-20 0)">
    <ellipse cx={744} cy={1296} rx={88} ry={11} fill="#ddd6c8" opacity={0.85} />
    <path d="M 696 1276 Q 700 1304 744 1306 Q 788 1304 792 1276 Z" fill="#d8d2c6" />
    <ellipse cx={744} cy={1276} rx={48} ry={10} fill="#bfb7a8" />
    <ellipse cx={744} cy={1278} rx={40} ry={7} fill="#9a6e45" />
    <path d="M 806 1296 L 852 1286" stroke="#c8c3ba" strokeWidth={6} strokeLinecap="round" />
    <ellipse cx={858} cy={1285} rx={9} ry={5} fill="#c8c3ba" />
    {[0, 1].map((i) => {
      const k = ((t * 0.35 + i * 0.5) % 1);
      return <path key={i} d={`M ${734 + i * 18} ${1266 - 50 * k} q 8 -14 0 -26 q -8 -12 0 -24`} stroke="#ffffff" strokeWidth={3} fill="none" opacity={0.18 * Math.sin(Math.PI * k)} />;
    })}
  </g>
);

// ── the hero ────────────────────────────────────────────────────────────────────────────────────────────────────────────
type Face = { lid: number; brow: number; smile: number; look: P; blink: number; glisten: number; shut?: boolean };

// a round head, sad half-lidded eyes, worried brows; drawn upright at (0,0) — the caller rotates / places it
const HeroHead: React.FC<{ r: number; face: Face; fill?: string; light?: number }> = ({ r, face, fill = HERO, light = 0 }) => {
  const s = r / 85;
  const cover = clamp(Math.max(face.lid, face.blink));
  return (
    <g>
      <circle cx={0} cy={0} r={r} fill={fill} stroke={INK} strokeWidth={5} />
      {light > 0 && <circle cx={0} cy={0} r={r - 3} fill="#d7e6ff" opacity={0.42 * light} />}
      {[-1, 1].map((side) => {
        const ex = side * 28 * s, ey = -4 * s, rx = 17 * s, ry = 21 * s;
        const id = `alEye${side}${Math.round(r)}`;
        const lidY = ey - ry + 2 * ry * cover;
        return (
          <g key={side}>
            {face.shut ? (
              <path d={`M ${ex - rx} ${ey + 2} Q ${ex} ${ey + 12 * s} ${ex + rx} ${ey + 2}`} stroke={INK} strokeWidth={6 * s} strokeLinecap="round" fill="none" />
            ) : (
              <>
                <defs><clipPath id={id}><ellipse cx={ex} cy={ey} rx={rx} ry={ry} /></clipPath></defs>
                <ellipse cx={ex} cy={ey} rx={rx} ry={ry} fill="#f3f0ea" />
                <g clipPath={`url(#${id})`}>
                  <circle cx={ex + face.look[0] * 6 * s} cy={ey + face.look[1] * 6 * s + 4 * s} r={9.5 * s} fill="#15161c" />
                  <circle cx={ex + face.look[0] * 6 * s + 3 * s} cy={ey + face.look[1] * 6 * s} r={3 * s} fill="#fff" />
                  {face.glisten > 0 && <ellipse cx={ex} cy={ey + ry - 4 * s} rx={rx - 2} ry={5 * s} fill="#cfe6ff" opacity={0.7 * face.glisten} />}
                  <rect x={ex - rx - 2} y={ey - ry - 2} width={2 * rx + 4} height={lidY - (ey - ry) + 2} fill={fill} />
                </g>
                <path d={`M ${ex - rx} ${lidY} Q ${ex} ${lidY + 3 * s} ${ex + rx} ${lidY}`} stroke={INK} strokeWidth={5 * s} strokeLinecap="round" fill="none" />
              </>
            )}
            {/* worried brows: the inner ends lift */}
            <path d={`M ${ex - side * 16 * s} ${ey - 30 * s - 10 * face.brow * s} Q ${ex} ${ey - 36 * s - 4 * face.brow * s} ${ex + side * 16 * s} ${ey - 30 * s + 2 * face.brow * s}`} stroke={INK} strokeWidth={6 * s} strokeLinecap="round" fill="none" />
          </g>
        );
      })}
      <path d={`M ${-12 * s} ${40 * s - 3 * face.smile * s} Q 0 ${40 * s + 9 * face.smile * s} ${12 * s} ${40 * s - 3 * face.smile * s}`} stroke={INK} strokeWidth={5 * s} strokeLinecap="round" fill="none" />
    </g>
  );
};

// a tear in head-local coordinates (falls along the face's own "down")
const Tear: React.FC<{ x: number; y: number; t: number; start: number; s?: number }> = ({ x, y, t, start, s = 1 }) => {
  if (t < start || t > start + 4.5) return null;
  const well = clamp((t - start) / 0.5);
  const roll = clamp((t - start - 0.5) / 2.6);
  const k = 1 - Math.pow(1 - roll, 2);
  const fade = 1 - clamp((t - start - 3.4) / 1.1);
  return (
    <g opacity={fade}>
      <ellipse cx={x} cy={y} rx={12 * s} ry={4 * s * well} fill="#d9ecff" opacity={0.8 * well} />
      {roll > 0 && <path d={`M ${x} ${y} L ${x + 2} ${y + 70 * s * k}`} stroke="#cfe6ff" strokeWidth={3} opacity={0.4} />}
      {roll > 0 && <path transform={`translate(${x + 2} ${y + 70 * s * k})`} d={`M 0 ${-12 * s} C ${5 * s} ${-4 * s} ${8 * s} ${2 * s} ${8 * s} ${5 * s} A ${8 * s} ${8 * s} 0 0 1 ${-8 * s} ${5 * s} C ${-8 * s} ${2 * s} ${-5 * s} ${-4 * s} 0 ${-12 * s} Z`} fill="#e3f1ff" />}
    </g>
  );
};

const limb = (pts: P[]) => `M ${pts.map((p) => p.join(" ")).join(" L ")}`;
const Arm: React.FC<{ pts: P[]; w?: number }> = ({ pts, w = 30 }) => (
  <g>
    <path d={limb(pts)} stroke={INK} strokeWidth={w + 10} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <path d={limb(pts)} stroke={HERO} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </g>
);
const Torso: React.FC<{ a: P; b: P; w?: number }> = ({ a, b, w = 92 }) => (
  <g>
    <path d={limb([a, b])} stroke={INK} strokeWidth={w + 10} strokeLinecap="round" fill="none" />
    <path d={limb([a, b])} stroke={HERO_SHADE} strokeWidth={w} strokeLinecap="round" fill="none" />
    <path d={limb([[a[0] - w * 0.12, a[1]], [b[0] - w * 0.12, b[1]]])} stroke={HERO} strokeWidth={w * 0.7} strokeLinecap="round" fill="none" />
  </g>
);
const Phone: React.FC<{ c: P; deg: number; on: number; flat?: boolean }> = ({ c, deg, on, flat }) => (
  <g transform={`translate(${c[0]} ${c[1]}) rotate(${deg})`}>
    {flat ? (
      <rect x={-38} y={-8} width={76} height={16} rx={5} fill="#101116" />
    ) : (
      <>
        <rect x={-28} y={-50} width={56} height={100} rx={10} fill="#101116" stroke="#2a2c36" strokeWidth={3} />
        <circle cx={-14} cy={-36} r={4} fill="#2f3240" />
        {on > 0 && <rect x={-31} y={-53} width={62} height={106} rx={12} fill="none" stroke="#bcd8ff" strokeWidth={3} opacity={0.5 * on} />}
      </>
    )}
  </g>
);
const PhoneGlow: React.FC<{ c: P; on: number; r?: number }> = ({ c, on, r = 190 }) => (on > 0 ? <circle cx={c[0]} cy={c[1]} r={r} fill="url(#alPhoneGlow)" opacity={on} /> : null);

// the blanket over a lying body: `knees` bends it into the curled shape of the last beat
const Blanket: React.FC<{ top: number; knees: number; breathe: number }> = ({ top, knees, breathe }) => {
  const b = breathe * 4;
  const kx = lerp(430, 400, knees), ky = lerp(1262, 1214, knees);
  return (
    <g>
      <path d={`M 236 ${top} Q 300 ${top - 34 - b} 360 ${1240 - b} Q ${kx - 40} ${1250 - b} ${kx} ${ky} Q ${kx + 40} ${ky - 8 * knees} 492 1290 L 496 1404 Q 380 1420 236 1404 Z`} fill="#4f6e73" stroke={INK} strokeWidth={5} />
      <path d={`M 236 ${top + 4} Q 300 ${top - 30 - b} 358 ${1244 - b}`} stroke="#d8d3c9" strokeWidth={16} strokeLinecap="round" fill="none" />
      <path d={`M 290 1320 Q 360 1300 420 1340`} stroke="#3e5a5f" strokeWidth={5} fill="none" opacity={0.7} />
    </g>
  );
};

const Pillow: React.FC<{ raised: number }> = ({ raised }) => (
  <path d={`M 104 ${1300 - 30 * raised} Q 96 ${1214 - 40 * raised} 150 ${1208 - 46 * raised} L 290 ${1204 - 30 * raised} Q 322 ${1240 - 20 * raised} 310 ${1300} Z`} fill="#dedad2" stroke={INK} strokeWidth={4} />
);

// the bed while the hero is at the table or the window: the pillow and the blanket stay where they were left
const EmptyBed: React.FC = () => (
  <g>
    <Pillow raised={0} />
    <path d="M 236 1284 Q 300 1266 360 1276 Q 430 1270 492 1290 L 496 1404 Q 380 1420 236 1404 Z" fill="#4f6e73" stroke={INK} strokeWidth={5} />
    <path d="M 236 1288 Q 300 1270 358 1280" stroke="#d8d3c9" strokeWidth={16} strokeLinecap="round" fill="none" />
  </g>
);

// the whole room is drawn 1.1x around y 1060 so the hero reads larger in the fixed wide shot (the window top stays at y ~418,
// the seated head's right edge inside x 880)
const SCALE = 1.1;
const SCALE_AT = 1060;

// ── the phone card (photo / chat) ───────────────────────────────────────────────────────────────────────────────────────
const CARD = { x: 520, y: 780, w: 400, h: 690 };

const PhotoScreen: React.FC<{ zoom: number }> = ({ zoom }) => {
  // the loved one's face sits at (612, 690) on the screen; the close-in scales around it
  const z = 1 + 0.9 * zoom;
  return (
    <g transform={`translate(${612 * (1 - z)} ${690 * (1 - z)}) scale(${z})`}>
      <rect x={320} y={435} width={400} height={690} fill="#a7d0d6" />
      <circle cx={660} cy={520} r={38} fill="#fff3c4" opacity={0.9} />
      <path d="M 320 980 Q 520 940 720 990 L 720 1125 L 320 1125 Z" fill="#8fae7b" />
      <path d="M 320 1010 Q 470 985 720 1030" stroke="#7d9b6a" strokeWidth={6} fill="none" />
      {/* the hero, younger and lighter: a small smile */}
      <g>
        <path d="M 452 800 L 452 960" stroke={INK} strokeWidth={60} strokeLinecap="round" />
        <path d="M 452 800 L 452 960" stroke={HERO} strokeWidth={50} strokeLinecap="round" />
        <path d="M 432 960 L 426 1060 M 472 960 L 478 1060" stroke={INK} strokeWidth={26} strokeLinecap="round" />
        <path d="M 432 960 L 426 1060 M 472 960 L 478 1060" stroke={HERO} strokeWidth={18} strokeLinecap="round" />
        <path d="M 428 820 L 400 900 L 398 960" stroke={INK} strokeWidth={24} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M 428 820 L 400 900 L 398 960" stroke={HERO} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <g transform="translate(452 728)">
          <circle r={62} fill={HERO} stroke={INK} strokeWidth={4} />
          <circle cx={-20} cy={-6} r={8} fill={INK} /><circle cx={20} cy={-6} r={8} fill={INK} />
          <path d="M -16 22 Q 0 34 16 22" stroke={INK} strokeWidth={4} strokeLinecap="round" fill="none" />
        </g>
      </g>
      {/* the loved one: warm, glowing, a wide smile, an arm around the hero's shoulders */}
      <g>
        <path d="M 600 790 L 606 960" stroke={INK} strokeWidth={62} strokeLinecap="round" />
        <path d="M 600 790 L 606 960" stroke={LOVED} strokeWidth={52} strokeLinecap="round" />
        <path d="M 586 960 L 580 1060 M 626 960 L 634 1060" stroke={INK} strokeWidth={26} strokeLinecap="round" />
        <path d="M 586 960 L 580 1060 M 626 960 L 634 1060" stroke={LOVED} strokeWidth={18} strokeLinecap="round" />
        <path d="M 578 812 L 520 800 L 470 806" stroke={INK} strokeWidth={24} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M 578 812 L 520 800 L 470 806" stroke={LOVED} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <circle cx={466} cy={806} r={13} fill={LOVED} stroke={INK} strokeWidth={4} />
        <g transform="translate(612 690) rotate(8)">
          <circle r={64} fill={LOVED} stroke={INK} strokeWidth={4} />
          <path d="M -32 -8 Q -20 -20 -8 -8 M 8 -8 Q 20 -20 32 -8" stroke={INK} strokeWidth={6} strokeLinecap="round" fill="none" />
          <path d="M -24 16 Q 0 46 24 16 Z" fill="#6a3a34" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <circle cx={-40} cy={14} r={9} fill="#f2a99a" opacity={0.6} /><circle cx={40} cy={14} r={9} fill="#f2a99a" opacity={0.6} />
        </g>
      </g>
    </g>
  );
};

const ChatScreen: React.FC<{ t: number; l3?: Line; l4?: Line }> = ({ t, l3, l4 }) => {
  const b3 = l3 ? l3.at : 37.5, b4 = l4 ? l4.at : 39.9;
  const typing = t >= CHAT[0] + 0.5 && t < b3;
  const pop = (s: number) => clamp((t - s) / 0.18);
  const bubble = (y: number, k: number, right: boolean, text: string[], fill: string) => {
    if (k <= 0) return null;
    const w = 340, h = 34 + 42 * text.length;
    const x = right ? 700 - 18 - w : 340 + 18;
    return (
      <g transform={`translate(${x + (right ? w : 0)} ${y}) scale(${0.85 + 0.15 * k}) translate(${-(x + (right ? w : 0))} ${-y})`} opacity={k}>
        <rect x={x} y={y} width={w} height={h} rx={26} fill={fill} />
        {text.map((s, i) => <text key={i} x={x + 22} y={y + 52 + 42 * i} fontFamily={sans} fontWeight={500} fontSize={34} fill="#ffffff">{s}</text>)}
      </g>
    );
  };
  return (
    <g>
      <rect x={320} y={435} width={400} height={690} fill="#0f1217" />
      <rect x={320} y={435} width={400} height={96} fill="#171b22" />
      <circle cx={378} cy={490} r={26} fill={LOVED} stroke="#0f1217" strokeWidth={3} />
      <path d="M 366 486 Q 371 480 376 486 M 380 486 Q 385 480 390 486" stroke={INK} strokeWidth={3} strokeLinecap="round" fill="none" />
      <path d="M 370 498 Q 378 506 386 498" stroke={INK} strokeWidth={3} strokeLinecap="round" fill="none" />
      <rect x={420} y={470} width={120} height={14} rx={7} fill="#3a404c" />
      <rect x={420} y={494} width={70} height={10} rx={5} fill="#2a2f38" />
      {typing && (
        <g>
          <rect x={358} y={600} width={120} height={64} rx={26} fill="#3a3f48" />
          {[0, 1, 2].map((i) => <circle key={i} cx={392 + i * 26} cy={632} r={8} fill="#c9ccd3" opacity={0.35 + 0.65 * Math.max(0, Math.sin((t * 6 - i * 0.9)))} />)}
        </g>
      )}
      {bubble(600, pop(b3 - 0.05), false, ["Can we go for a", "walk tonight?"], "#3a3f48")}
      {bubble(760, pop(b4 - 0.05), true, ["Sorry, not today.", "I'm busy."], "#2f7de1")}
    </g>
  );
};

const PhoneCard: React.FC<{ k: number; children: React.ReactNode }> = ({ k, children }) => {
  if (k <= 0) return null;
  const { x, y, w, h } = CARD;
  return (
    <g opacity={k} transform={`translate(0 ${(1 - k) * 40})`}>
      <defs><clipPath id="alScreen"><rect x={x - w / 2} y={y - h / 2 + 30} width={w} height={h - 30} rx={30} /></clipPath></defs>
      <rect x={x - w / 2 - 16} y={y - h / 2 + 14} width={w + 32} height={h} rx={44} fill="#0b0c10" stroke="#2a2d38" strokeWidth={4} />
      <g clipPath="url(#alScreen)">{children}</g>
      <rect x={x - 50} y={y - h / 2 + 28} width={100} height={22} rx={11} fill="#0b0c10" />
      <rect x={x - w / 2 - 16} y={y - h / 2 + 14} width={w + 32} height={h} rx={44} fill="none" stroke="#bcd8ff" strokeOpacity={0.25} strokeWidth={10} />
    </g>
  );
};

// ── the inner voice in the HUD band ─────────────────────────────────────────────────────────────────────────────────────
const accent = (r: RaceSpec, w: string) => (r.accent ?? []).includes(w.toLowerCase().replace(/[^a-z']/g, ""));
const HUD_TOP = 222;
// a line longer than ONE_LINE characters breaks into two balanced lines (after a sentence end when there is one), so no
// single word is left alone on the second line ("Nothing has color without / you.")
const ONE_LINE = 20;
function breakAt(ws: string[]) {
  const len = (a: string[]) => a.join(" ").length;
  if (len(ws) <= ONE_LINE) return -1;
  let best = -1, cost = Infinity;
  for (let k = 1; k < ws.length; k++) {
    const c = Math.max(len(ws.slice(0, k)), len(ws.slice(k))) - (/[.?!,]$/.test(ws[k - 1]) ? 6 : 0) + (ws.length - k === 1 && !/[.?!,]$/.test(ws[k - 1]) ? 8 : 0);
    if (c < cost) { cost = c; best = k; }
  }
  return best;
}

const InnerVoice: React.FC<{ r: RaceSpec; t: number; title: string }> = ({ r, t, title }) => {
  const vo = (r.voiceover ?? []).filter((l) => l.speaker === "A" && l.words);
  const chat = (r.voiceover ?? []).filter((l) => l.speaker === "B");
  // the title holds from frame 0 to the first dip; each inner-voice line shows from its first word until the next line
  // (or 1.8 s after it ends), the words lighting up as they are heard; the chat lines live in the bubbles instead
  const titleK = 1 - ease((t - 4.2) / 0.3);
  let cur: Line | undefined;
  // the hero's old reply lives in the chat bubble while the card is up, so it is not repeated in the HUD band
  for (const l of vo) if (t >= l.at - 0.05 && !(l.at > CHAT[0] && l.at < CHAT[1])) cur = l;
  const nextAt = cur ? Math.min(...[...vo, ...chat].filter((l) => l.at > cur!.at).map((l) => l.at), 1e9) : 0;
  const show = cur ? Math.min(1, clamp((t - cur.at + 0.05) / 0.15)) * (1 - ease((t - Math.min(nextAt - 0.1, cur.at + cur.dur + 1.8)) / 0.3)) : 0;
  const style: React.CSSProperties = { position: "absolute", left: 140, top: HUD_TOP, width: 800, height: 140, display: "flex", flexWrap: "wrap", justifyContent: "center", alignContent: "center", columnGap: "0.24em", fontFamily: serif, fontStyle: "italic", fontWeight: 500, lineHeight: 1.0, textAlign: "center" };
  const shadow = "0 3px 14px rgba(0,0,0,0.9), 0 0 3px rgba(0,0,0,0.9)";
  return (
    <>
      {titleK > 0 && (
        <div style={{ ...style, fontSize: 80, opacity: titleK, color: "#f4efe6", textShadow: shadow }}>
          {title.split(" ").map((w, i, all) => <React.Fragment key={i}>{i > 0 && i === breakAt(all) && <div style={{ flexBasis: "100%", height: 0 }} />}<span>{w}</span></React.Fragment>)}
        </div>
      )}
      {cur && show > 0 && (
        <div style={{ ...style, fontSize: 84, opacity: show, transform: `translateY(${(1 - show) * 6}px)` }}>
          {cur.text!.split(/\s+/).map((w, i) => {
            const on = t >= cur!.at + cur!.words![i][1] - 0.02;
            const all = cur!.text!.split(/\s+/);
            return <React.Fragment key={i}>{i > 0 && i === breakAt(all) && <div style={{ flexBasis: "100%", height: 0 }} />}<span style={{ color: on ? (accent(r, w) ? "#f6c978" : "#ffffff") : "rgba(170,170,180,0.45)", textShadow: shadow }}>{w}</span></React.Fragment>;
          })}
        </div>
      )}
    </>
  );
};

// ── the scene ──────────────────────────────────────────────────────────────────────────────────────────────────────────
export const AloneSet: React.FC<{ r: RaceSpec; t: number }> = ({ r, t }) => {
  const vo = r.voiceover ?? [];
  const tearsAt = vo.filter((l) => l.acts?.includes("tear")).map((l) => l.at);
  const beat = beatAt(t);
  const t0 = beatStart(t);
  const breathe = Math.sin((t / 4.4) * 2 * Math.PI);
  const sat = 1 - 0.85 * ease((t - DRAIN[0]) / (DRAIN[1] - DRAIN[0])) + 0.2 * ease((t - 54.4) / 0.6);
  const lampOn = 1 - 0.35 * ease((t - DRAIN[0]) / 2);

  const photo = Math.max(win(t, PHOTO1[0], PHOTO1[1], 0.3), win(t, PHOTO2[0], PHOTO2[1], 0.3));
  const chat = win(t, CHAT[0], CHAT[1], 0.3);
  const zoom = ease((t - 13.3) / 1.0) * (1 - ease((t - 14.7) / 0.3)) * (t < 16 ? 1 : 0);
  const sadFace = (extra = 0): Face => ({ lid: 0.42 + extra, brow: 1, smile: -0.8, look: [0, 0.3], blink: blink(t, 0.4), glisten: 0.5 });

  let hero: React.ReactNode = null;
  let front: React.ReactNode = null; // drawn after the table top
  let glow: P | null = null;
  let glowOn = 0;

  if (beat === "bedAwake" || beat === "bedCurl") {
    const curl = beat === "bedCurl";
    const head: P = curl ? [196, 1232] : [200, 1214];
    const deg = curl ? -78 : -16;
    const face: Face = { ...sadFace(curl ? 0.12 : 0), look: curl ? [0.6, 0.1] : [0.3, -0.2], glisten: 0.7 };
    hero = (
      <g>
        <Pillow raised={0} />
        <g transform={`translate(${head[0]} ${head[1] + breathe * 1.5}) rotate(${deg})`}>
          <HeroHead r={78} face={face} />
          {curl && tearsAt.filter((a) => a > 50).map((a, i) => <Tear key={i} x={-28} y={14} t={t} start={a + 0.2} s={0.9} />)}
          {!curl && <Tear x={28} y={14} t={t} start={1.0} s={0.9} />}
        </g>
        {curl && <g><path d={limb([[300, 1300], [268, 1262], [236, 1270]])} stroke={INK} strokeWidth={36} strokeLinecap="round" strokeLinejoin="round" fill="none" /><path d={limb([[300, 1300], [268, 1262], [236, 1270]])} stroke={HERO} strokeWidth={26} strokeLinecap="round" strokeLinejoin="round" fill="none" /></g>}
        <Blanket top={curl ? 1270 : 1262} knees={curl ? 1 : 0} breathe={breathe} />
      </g>
    );
  } else if (beat === "bedPhone" || beat === "bedChat") {
    // propped on the pillow, the phone held up over the face; it goes dark and comes down to the chest at the end
    const down = beat === "bedPhone" ? ease((t - 16.9) / 0.7) : ease((t - 43.2) / 0.7);
    const on = (1 - ease((t - (beat === "bedPhone" ? 16.8 : 43.1)) / 0.25)) * ease((t - t0 - 0.1) / 0.4);
    const head: P = [214, 1178];
    const hand: P = [lerp(334, 360, down), lerp(1118, 1250, down)];
    glow = [258, 1160];
    glowOn = on;
    hero = (
      <g>
        <Pillow raised={1} />
        <g transform={`translate(${head[0]} ${head[1] + breathe * 1.5}) rotate(${lerp(-8, -14, down)})`}>
          <HeroHead r={80} face={{ ...sadFace(0.05 + 0.15 * down), look: down > 0.5 ? [0.2, 0.6] : [0.7, -0.5], glisten: 0.6 }} light={on} />
          {beat === "bedChat" && <Tear x={28} y={14} t={t} start={41.0} s={0.9} />}
        </g>
        <Blanket top={1262} knees={0} breathe={breathe} />
        {down < 0.6 ? (
          <g>
            <Arm pts={[[318, 1290], [372, 1220], hand]} w={28} />
            <Phone c={[hand[0] - 4, hand[1] - 34]} deg={-24} on={on} />
          </g>
        ) : (
          <g>
            <Phone c={[372, 1258]} deg={-6} on={0} flat />
            <ellipse cx={346} cy={1258} rx={22} ry={17} fill={HERO} stroke={INK} strokeWidth={5} />
          </g>
        )}
      </g>
    );
  } else if (beat === "window") {
    // standing in the middle of the room, arms hanging, the moonlight on one side
    const x = 540, by = breathe * 2;
    const head: P = [x + 2, 1004 + by];
    hero = (
      <g>
        <ellipse cx={x} cy={1668} rx={110} ry={18} fill="#000" opacity={0.35} />
        <Arm pts={[[x - 22, 1384], [x - 30, 1520], [x - 36, 1650]]} w={34} />
        <Arm pts={[[x + 22, 1384], [x + 30, 1520], [x + 36, 1650]]} w={34} />
        <Torso a={[x, 1124 + by]} b={[x, 1372]} />
        <Arm pts={[[x - 40, 1146 + by], [x - 62, 1262], [x - 58, 1372]]} />
        <Arm pts={[[x + 40, 1146 + by], [x + 62, 1262], [x + 58, 1372]]} />
        <g transform={`translate(${head[0]} ${head[1]}) rotate(${4 + 2 * Math.sin(t * 0.5)})`}>
          <HeroHead r={86} face={{ ...sadFace(0.1), look: [0, 0.35], glisten: 0.8 }} />
        </g>
      </g>
    );
  } else {
    // seated behind the table, facing us
    const x = 770;
    const cry = beat === "tableCry";
    const sob = cry ? Math.sin(t * 9) * 2.2 * win(t, CRY + 0.5, 33, 0.5) : 0;
    const by = breathe * 2 + sob;
    const tilt = beat === "table" ? -11 : cry ? 0 : -3;
    const head: P = [x - (beat === "table" ? 18 : 0), 1022 + by + (cry ? 12 : 0)];
    const setDown = beat === "tablePhone" ? ease((t - PHONE_DOWN) / 0.8) : 1;
    const on = beat === "tablePhone" ? (1 - ease((t - PHONE_DOWN - 0.1) / 0.3)) * ease((t - t0 - 0.2) / 0.4) : 0;
    let arms: React.ReactNode;
    if (beat === "table") {
      arms = (
        <g>
          <Arm pts={[[x + 42, 1150 + by], [x + 104, 1250], [x + 132, 1292]]} />
          <Arm pts={[[x - 42, 1150 + by], [x - 104, 1270], [x - 82, 1060 + by]]} />
        </g>
      );
    } else if (beat === "tablePhone") {
      const hy = lerp(1146, 1290, setDown), hx = lerp(x, x + 110, setDown);
      glow = [x, 1080];
      glowOn = on;
      arms = (
        <g>
          <Arm pts={[[x - 42, 1150 + by], [x - 74, 1262], [hx - 18, hy]]} />
          <Arm pts={[[x + 42, 1150 + by], [x + 82, 1262], [hx + 18, hy]]} />
        </g>
      );
      front = setDown < 0.98 ? <Phone c={[hx, hy - 30]} deg={lerp(0, -10, setDown)} on={on} /> : null;
    } else {
      const lift = ease((t - CRY) / 0.6);
      arms = (
        <g>
          <Arm pts={[[x - 42, 1150 + by], [x - 86, 1262], [lerp(x - 70, x - 26, lift), lerp(1292, 1018 + by + 12, lift)]]} />
          <Arm pts={[[x + 42, 1150 + by], [x + 86, 1262], [lerp(x + 120, x + 26, lift), lerp(1292, 1018 + by + 12, lift)]]} />
        </g>
      );
    }
    const handsOver = cry ? ease((t - CRY) / 0.6) : 0;
    hero = (
      <g>
        <Torso a={[x, 1120 + by]} b={[x, 1300]} />
        <g transform={`translate(${head[0]} ${head[1]}) rotate(${tilt})`}>
          <HeroHead r={85} face={{ ...sadFace(beat === "tablePhone" ? 0 : 0.08), look: beat === "tablePhone" && on > 0.5 ? [0, 0.7] : [0, 0.3], glisten: 0.7 }} light={on} />
        </g>
        {arms}
        {handsOver > 0.5 && [-1, 1].map((s) => <circle key={s} cx={x + s * 26} cy={1030 + by} r={24} fill={HERO} stroke={INK} strokeWidth={5} />)}
        {cry && [0, 1, 2, 3].map((i) => {
          const start = CRY + 1.4 + i * 1.6;
          const k = clamp((t - start) / 0.9);
          if (t < start || k >= 1) return null;
          return <path key={i} transform={`translate(${x + (i % 2 ? 40 : -40)} ${1066 + by + 200 * k * k})`} d="M 0 -10 C 4 -3 7 2 7 5 A 7 7 0 0 1 -7 5 C -7 2 -4 -3 0 -10 Z" fill="#dff0ff" opacity={1 - k} />;
        })}
      </g>
    );
    front = (
      <g>
        {front}
        <Bowl t={t} />
        {(beat === "tableCry" || setDown >= 0.98) && <Phone c={[x + 110, 1290]} deg={-4} on={0} flat />}
      </g>
    );
  }

  const seated = beat === "table" || beat === "tablePhone" || beat === "tableCry";
  const inBed = beat.startsWith("bed");
  const d = dark(t);
  const l3 = vo.find((l) => l.speaker === "B");
  const l4 = l3 ? vo[vo.indexOf(l3) + 1] : undefined;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, overflow: "hidden", background: "#0b0b0e" }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0, filter: `saturate(${clamp(sat, 0, 1)})` }}>
        <defs>
          <radialGradient id="alPhoneGlow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#cfe2ff" stopOpacity={0.45} />
            <stop offset="1" stopColor="#cfe2ff" stopOpacity={0} />
          </radialGradient>
          <radialGradient id="alVignette" cx="0.5" cy="0.52" r="0.75">
            <stop offset="0.55" stopColor="#000" stopOpacity={0} />
            <stop offset="1" stopColor="#000" stopOpacity={0.6} />
          </radialGradient>
        </defs>
        <g transform={`translate(540 ${SCALE_AT}) scale(${SCALE}) translate(-540 ${-SCALE_AT})`}>
        <Room t={t} lamp={lampOn} />
        {!inBed && <EmptyBed />}
        {!seated && <TableTop />}
        {!seated && <Bowl t={t} />}
        {!seated && beat !== "bedAwake" && beat !== "bedPhone" && <Phone c={[880, 1290]} deg={-4} on={0} flat />}
        {hero}
        {seated && <TableTop />}
        {seated && front}
        {glow && <PhoneGlow c={glow} on={glowOn} />}
        </g>
        <PhoneCard k={photo}><PhotoScreen zoom={zoom} /></PhoneCard>
        <PhoneCard k={chat}><ChatScreen t={t} l3={l3} l4={l4} /></PhoneCard>
        <rect x={0} y={0} width={W} height={H} fill="url(#alVignette)" />
        <rect x={0} y={0} width={W} height={H} fill="#000" opacity={0.94 * d} />
      </svg>
      <InnerVoice r={r} t={t} title={r.header ?? ""} />
    </div>
  );
};

// a soft tap as the phone goes down on the table, a pop for each chat bubble
export function aloneSfx(r: RaceSpec): Sfx[] {
  const b = (r.voiceover ?? []).filter((l) => l.speaker === "B")[0];
  const reply = b ? (r.voiceover ?? [])[(r.voiceover ?? []).indexOf(b) + 1] : undefined;
  const out: Sfx[] = [{ name: "tap", at: fr(PHONE_DOWN + 0.62), volume: 0.35 }];
  if (b) out.push({ name: "soft-pop", at: fr(b.at - 0.05), volume: 0.25 });
  if (reply) out.push({ name: "soft-pop", at: fr(reply.at - 0.05), volume: 0.25 });
  return out;
}
