import React from "react";
import { sans } from "../../fonts";
import { W, H } from "./Basement";

// "convo" set (#18+, owner VISUAL SPLIT, Dec 23 2026, 12:35 PM PKT): every new CoachFlow dialogue after PR #156 sits in one
// of the 8 atmospheric backgrounds from "Two Person Convo Scenes (No Subtitles)" (CoachFlow References), redrawn here at
// 1080x1920 WITHOUT the two silhouetted men. Claude Code's own stickman rig (DarkLamp.tsx, same head, limbs, line weight)
// sits cross-legged on each scene's ledge with the plain mug beside the listener and a small lantern between the two.
// "CoachFlow" is part of every scene, legible at phone size: the boat's hull, the bridge fascia, the bus livery, a carved
// stepwell tablet, the bench plate, the tank lettering, a signpost under the lighthouse and the station board.
// Each scene = a back layer (sky, far scenery, the ledge) + a front layer (reeds, snow, bokeh, spray, vignette) drawn
// over the figures. Geometry: `ledge` = screen y the figures sit on, `k` = their scale (unscaled ground at CONVO_GROUND).

export const CONVO_SCENES = [
  "fog-boat",
  "unfinished-bridge",
  "dead-bus",
  "stepwell",
  "snow-lamp",
  "water-tower",
  "lighthouse",
  "railway-end",
] as const;
export type ConvoScene = (typeof CONVO_SCENES)[number];

export const CONVO_GROUND = 1180; // the seated figures' unscaled ground line (DarkLamp.tsx)
export const CONVO_GEO: Record<ConvoScene, { ledge: number; k: number; lantern: "lantern" | "candle" | null; rim: string; sign: { x: number; y: number } }> = {
  "fog-boat": { ledge: 1132, k: 0.72, lantern: "lantern", rim: "#ffcf8a", sign: { x: 540, y: 1192 } },
  "unfinished-bridge": { ledge: 1040, k: 0.72, lantern: "lantern", rim: "#ffe3c2", sign: { x: 250, y: 1080 } },
  "dead-bus": { ledge: 1004, k: 0.72, lantern: "lantern", rim: "#ffd38f", sign: { x: 430, y: 1222 } },
  "stepwell": { ledge: 1250, k: 0.72, lantern: "candle", rim: "#ffc477", sign: { x: 540, y: 840 } },
  "snow-lamp": { ledge: 1240, k: 0.72, lantern: null, rim: "#ffe2a6", sign: { x: 540, y: 1279 } },
  "water-tower": { ledge: 1100, k: 0.72, lantern: "lantern", rim: "#ffc48c", sign: { x: 540, y: 698 } },
  "lighthouse": { ledge: 1290, k: 0.72, lantern: "lantern", rim: "#ffcf8a", sign: { x: 940, y: 1180 } },
  "railway-end": { ledge: 1290, k: 0.72, lantern: "lantern", rim: "#ffd9b8", sign: { x: 168, y: 900 } },
};

export const isConvoScene = (s: unknown): s is ConvoScene => typeof s === "string" && (CONVO_SCENES as readonly string[]).includes(s);

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const flick = (t: number, s = 0) => 0.86 + 0.08 * Math.sin(t * 9.3 + s) + 0.06 * Math.sin(t * 23.1 + 2 * s);

// ── shared pieces ──────────────────────────────────────────────────────────────────────────────────────────────────────────
export const ConvoDefs: React.FC<{ scene: ConvoScene }> = ({ scene }) => (
  <defs>
    <filter id="cvBlur2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={2} /></filter>
    <filter id="cvBlur6" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation={6} /></filter>
    <filter id="cvBlur14" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation={14} /></filter>
    <filter id="cvBlur30" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={30} /></filter>
    {/* a warm rim of lantern light around the figures, like the reference scenes' lit edges */}
    <filter id="cvRim" x="-10%" y="-10%" width="120%" height="120%">
      <feMorphology in="SourceAlpha" operator="dilate" radius={3} result="grow" />
      <feGaussianBlur in="grow" stdDeviation={1.6} result="soft" />
      <feFlood floodColor={CONVO_GEO[scene].rim} floodOpacity={0.78} />
      <feComposite in2="soft" operator="in" result="rim" />
      <feMerge><feMergeNode in="rim" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <radialGradient id="cvWarm" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#ffd590" stopOpacity={0.75} />
      <stop offset="0.4" stopColor="#ffb85c" stopOpacity={0.22} />
      <stop offset="1" stopColor="#ff9a3c" stopOpacity={0} />
    </radialGradient>
    {/* a soft dark band behind the captions, so dim upcoming words still read over the bright scenes */}
    <linearGradient id="cvCapScrim" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#000" stopOpacity={0} />
      <stop offset="0.22" stopColor="#000" stopOpacity={0.7} />
      <stop offset="0.78" stopColor="#000" stopOpacity={0.7} />
      <stop offset="1" stopColor="#000" stopOpacity={0} />
    </linearGradient>
    <radialGradient id="cvVignette" cx="0.5" cy="0.48" r="0.75">
      <stop offset="0.55" stopColor="#000" stopOpacity={0} />
      <stop offset="1" stopColor="#000" stopOpacity={0.62} />
    </radialGradient>
  </defs>
);

const Glow: React.FC<{ x: number; y: number; r: number; o?: number }> = ({ x, y, r, o = 1 }) => (
  <ellipse cx={x} cy={y} rx={r} ry={r} fill="url(#cvWarm)" opacity={o} />
);

export const Lantern: React.FC<{ x: number; y: number; k: number; t: number }> = ({ x, y, k, t }) => {
  const f = flick(t);
  const s = k / 0.62; // drawn for k 0.62
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <Glow x={0} y={-24} r={150} o={0.9 * f} />
      <rect x={-15} y={-50} width={30} height={46} rx={4} fill="#fff1cf" opacity={0.95} />
      <rect x={-15} y={-50} width={30} height={46} rx={4} fill="none" stroke="#2a2118" strokeWidth={4} />
      <rect x={-6} y={-40} width={12} height={26} rx={5} fill="#ffd27a" opacity={f} />
      <rect x={-19} y={-56} width={38} height={8} rx={3} fill="#2a2118" />
      <rect x={-18} y={-6} width={36} height={7} rx={2} fill="#2a2118" />
      <path d="M -9 -56 Q 0 -72 9 -56" stroke="#2a2118" strokeWidth={4} fill="none" />
    </g>
  );
};

const Candle: React.FC<{ x: number; y: number; t: number; s?: number; seed?: number; glow?: number }> = ({ x, y, t, s = 1, seed = 0, glow = 1 }) => {
  const f = flick(t, seed);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <Glow x={0} y={-14} r={46} o={glow * f} />
      <rect x={-4} y={-14} width={8} height={18} rx={2} fill="#e9d9bd" />
      <path d={`M 0 ${-34 - 3 * f} Q 7 -22 0 -15 Q -7 -22 0 ${-34 - 3 * f}`} fill="#ffd27a" />
      <path d="M 0 -27 Q 3 -21 0 -17 Q -3 -21 0 -27" fill="#fff6dd" />
    </g>
  );
};

const Stars: React.FC<{ n: number; y0: number; y1: number; t: number; seed?: number; o?: number }> = ({ n, y0, y1, t, seed = 1, o = 1 }) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const x = rnd(i * 3 + seed) * W;
      const y = y0 + rnd(i * 7 + seed * 5) * (y1 - y0);
      const r = 0.8 + 2.2 * rnd(i * 11 + seed) ** 3;
      const tw = 0.55 + 0.45 * Math.sin(t * (0.8 + rnd(i) * 1.6) + i);
      return <circle key={i} cx={x} cy={y} r={r} fill="#fff" opacity={o * tw * (0.4 + 0.6 * (1 - (y - y0) / (y1 - y0 + 1)))} />;
    })}
  </g>
);

const Birds: React.FC<{ pts: [number, number][]; t: number; c?: string }> = ({ pts, t, c = "#4a3a5a" }) => (
  <g>
    {pts.map(([x, y], i) => {
      const fx = x + 14 * Math.sin(t * 0.25 + i);
      const flap = 5 * Math.sin(t * 5 + i * 1.7);
      return <path key={i} d={`M ${fx - 18} ${y} q 9 ${-8 - flap} 18 0 q 9 ${-8 - flap} 18 0`} stroke={c} strokeWidth={3.4} fill="none" strokeLinecap="round" />;
    })}
  </g>
);

// blurred cattails and grass in the foreground (the reference scenes' soft edges)
const Reeds: React.FC<{ side: "L" | "R"; t: number; c: string; y0: number; n?: number; seed?: number }> = ({ side, t, c, y0, n = 9, seed = 3 }) => (
  <g filter="url(#cvBlur6)" opacity={0.92}>
    {Array.from({ length: n }, (_, i) => {
      const bx = side === "L" ? 10 + rnd(i + seed) * 190 : W - 10 - rnd(i + seed) * 190;
      const top = y0 + rnd(i * 5 + seed) * 260;
      const sway = 10 * Math.sin(t * 0.7 + i * 1.3);
      const lean = (side === "L" ? 1 : -1) * (6 + rnd(i * 9) * 30);
      return (
        <g key={i}>
          <path d={`M ${bx} ${H} Q ${bx + lean * 0.4} ${(top + H) / 2} ${bx + lean + sway} ${top}`} stroke={c} strokeWidth={7} fill="none" strokeLinecap="round" />
          {i % 2 === 0 && <ellipse cx={bx + lean + sway} cy={top + 26} rx={11} ry={36} fill={c} />}
        </g>
      );
    })}
  </g>
);

const Sign: React.FC<{ x: number; y: number; size: number; color: string; stroke?: string; o?: number; spacing?: number; weight?: number }> = ({ x, y, size, color, stroke, o = 1, spacing = 0.02, weight = 800 }) => (
  <text x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontFamily={sans} fontWeight={weight} fontSize={size} letterSpacing={`${spacing}em`} fill={color} opacity={o} stroke={stroke} strokeWidth={stroke ? 1.4 : 0} paintOrder="stroke">
    CoachFlow
  </text>
);

const Vignette: React.FC = () => (
  <>
    <rect x={0} y={0} width={W} height={H} fill="url(#cvVignette)" />
    <rect x={0} y={1380} width={W} height={300} fill="url(#cvCapScrim)" />
  </>
);

// ── 01 between the fog and the lantern: a rowboat on a still misty lake ───────────────────────────────────────────────────
const FogBoatBack: React.FC<{ t: number }> = ({ t }) => {
  const L = CONVO_GEO["fog-boat"].ledge;
  const horizon = 1212;
  return (
    <>
      <defs>
        <linearGradient id="cvFogSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0e2224" />
          <stop offset="0.25" stopColor="#3f5d5d" />
          <stop offset="0.45" stopColor="#7a9d98" />
          <stop offset="0.6" stopColor="#bcd0c3" />
          <stop offset="0.64" stopColor="#c9d8cb" />
        </linearGradient>
        <linearGradient id="cvFogWater" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b1c2b2" />
          <stop offset="0.35" stopColor="#7b928c" />
          <stop offset="0.7" stopColor="#3f5f5e" />
          <stop offset="1" stopColor="#0c2324" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={W} height={horizon} fill="url(#cvFogSky)" />
      {/* slow drifting cloud bands */}
      <g filter="url(#cvBlur30)" opacity={0.55}>
        {[300, 470, 640, 820].map((y, i) => (
          <ellipse key={i} cx={540 + 220 * Math.sin(t * 0.12 + i * 2) + (i % 2 ? 200 : -200)} cy={y} rx={620} ry={46} fill={i % 2 ? "#a8c1ba" : "#8fb0aa"} />
        ))}
      </g>
      <Birds pts={[[300, 520], [372, 560], [820, 470]]} t={t} c="#2f4a48" />
      {/* warm light behind the boat */}
      <Glow x={560} y={L - 40} r={300} o={0.85} />
      {/* misty pine line on the far shore */}
      <g opacity={0.55}>
        {Array.from({ length: 22 }, (_, i) => {
          const x = i * 52 + (i % 3) * 8 - 10;
          if (x > 300 && x < 780) return null;
          const h = 120 + rnd(i + 4) * 90;
          return <polygon key={i} points={`${x},${horizon} ${x + 24},${horizon - h} ${x + 48},${horizon}`} fill="#7f9f97" />;
        })}
      </g>
      <rect x={0} y={horizon - 60} width={W} height={70} fill="#c7d6c9" opacity={0.6} filter="url(#cvBlur14)" />
      <rect x={0} y={horizon} width={W} height={H - horizon} fill="url(#cvFogWater)" />
      <g filter="url(#cvBlur14)" opacity={0.35}>
        {[0, 1, 2].map((i) => <ellipse key={i} cx={((t * (22 + i * 8) + i * 420) % 1600) - 260} cy={horizon + 6 + i * 18} rx={300} ry={16} fill="#e2ece4" />)}
      </g>
      {/* reflections: the glow and the boat */}
      <Glow x={560} y={horizon + 140} r={240} o={0.45} />
      <g opacity={0.3} filter="url(#cvBlur6)" transform={`translate(0 ${2 * horizon + 36}) scale(1 -1)`}>
        <path d={`M 250 ${L - 6} L 830 ${L - 6} Q 800 ${L + 96} 700 ${L + 104} L 380 ${L + 104} Q 280 ${L + 96} 250 ${L - 6} Z`} fill="#1a2423" />
      </g>
      {/* ripple lines */}
      {Array.from({ length: 7 }, (_, i) => {
        const y = horizon + 40 + i * 46;
        const dx = 30 * Math.sin(t * 0.5 + i);
        return <path key={i} d={`M ${120 + dx} ${y} h ${180 + i * 20} M ${700 - dx} ${y + 12} h ${140 + i * 16}`} stroke="#dfe9df" strokeWidth={2} opacity={0.18} />;
      })}
      {/* the rowboat: the figures sit on its gunwale line */}
      <path d={`M 240 ${L - 8} L 840 ${L - 8} Q 812 ${L + 92} 704 ${L + 102} L 376 ${L + 102} Q 268 ${L + 92} 240 ${L - 8} Z`} fill="#1e2725" />
      <path d={`M 240 ${L - 8} L 840 ${L - 8}`} stroke="#c9a46a" strokeWidth={6} strokeLinecap="round" opacity={0.8} />
      <path d={`M 262 ${L + 30} Q 540 ${L + 44} 818 ${L + 30}`} stroke="#33403d" strokeWidth={3} fill="none" />
      <Sign x={CONVO_GEO["fog-boat"].sign.x} y={CONVO_GEO["fog-boat"].sign.y + 4} size={44} color="#e8dcc0" o={0.9} spacing={0.06} />
      {/* an oar resting along the side */}
      <path d={`M 200 ${L + 58} L 420 ${L + 4}`} stroke="#2a2f2c" strokeWidth={10} strokeLinecap="round" />
      <ellipse cx={196} cy={L + 62} rx={32} ry={11} fill="#2a2f2c" transform={`rotate(-14 196 ${L + 62})`} />
    </>
  );
};
const FogBoatFront: React.FC<{ t: number }> = ({ t }) => (
  <>
    {/* the overhanging branch, out of focus */}
    <g filter="url(#cvBlur14)" opacity={0.9}>
      <path d="M -20 80 Q 300 40 640 330" stroke="#0a1616" strokeWidth={22} fill="none" />
      {Array.from({ length: 22 }, (_, i) => {
        const x = 20 + i * 27 + 10 * rnd(i + 5);
        const y = 66 + i * 12 + 4 * Math.sin(t * 0.6 + i);
        const len = 50 + rnd(i * 3 + 2) * 170;
        return <path key={i} d={`M ${x} ${y} q ${10 + 4 * Math.sin(t * 0.5 + i)} ${len * 0.5} ${-6 + 8 * rnd(i)} ${len}`} stroke="#0a1616" strokeWidth={10 + 10 * rnd(i * 7)} fill="none" strokeLinecap="round" />;
      })}
    </g>
    <Reeds side="L" t={t} c="#1d2b29" y0={1120} />
    <Reeds side="R" t={t} c="#1d2b29" y0={1080} seed={8} />
    <Vignette />
  </>
);

// ── 02 edge of the unfinished bridge: a broken span over a sea of cloud, the sun behind the words ─────────────────────────
const BridgeBack: React.FC<{ t: number }> = ({ t }) => {
  const L = CONVO_GEO["unfinished-bridge"].ledge;
  return (
    <>
      <defs>
        <linearGradient id="cvBrSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b2740" />
          <stop offset="0.18" stopColor="#5d4c68" />
          <stop offset="0.32" stopColor="#9a8094" />
          <stop offset="0.45" stopColor="#dcbab1" />
          <stop offset="0.55" stopColor="#f7d2b8" />
          <stop offset="1" stopColor="#b896a6" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={W} height={H} fill="url(#cvBrSky)" />
      {/* the sun and its haze, behind the space between the two */}
      <circle cx={430} cy={860} r={300} fill="#fff1e0" opacity={0.25} filter="url(#cvBlur30)" />
      <circle cx={430} cy={860} r={118} fill="#fffaf0" />
      <Birds pts={[[290, 420], [372, 476]]} t={t} c="#4b3a57" />
      {/* light rays from the sun down across the deck */}
      <g opacity={0.12}>
        {[-1, 0, 1, 2].map((i) => (
          <polygon key={i} points={`430,860 ${-60 + i * 120},${1500} ${10 + i * 120},${1500}`} fill="#fff" />
        ))}
      </g>
      {/* mountain ridges in the cloud sea */}
      <path d={`M 0 1250 L 200 1170 L 330 1215 L 520 1140 L 700 1210 L 900 1100 L 1080 1150 L 1080 1920 L 0 1920 Z`} fill="#b294a8" opacity={0.75} />
      <path d={`M 0 1420 L 260 1320 L 460 1380 L 760 1250 L 1080 1340 L 1080 1920 L 0 1920 Z`} fill="#8a6c86" opacity={0.8} />
      <path d={`M 0 1620 L 300 1520 L 620 1600 L 860 1500 L 1080 1560 L 1080 1920 L 0 1920 Z`} fill="#6d5470" opacity={0.85} />
      {/* the cloud sea drifting */}
      <g filter="url(#cvBlur30)" opacity={0.75}>
        {Array.from({ length: 7 }, (_, i) => (
          <ellipse key={i} cx={(i * 260 + t * 9) % 1500 - 200} cy={1250 + (i % 3) * 170} rx={360} ry={70} fill="#f0dfe6" />
        ))}
      </g>
      {/* the span: deck, fascia, pillar, railing, rebar at the broken end */}
      <path d={`M 120 ${L + 70} Q 160 ${L + 150} 170 ${L + 230} L 170 1720 L 280 1720 L 280 ${L + 230} Q 290 ${L + 150} 330 ${L + 70} Z`} fill="#2d2238" />
      <rect x={0} y={L} width={720} height={74} fill="#2a2036" />
      <rect x={0} y={L} width={720} height={7} fill="#f2c9a8" opacity={0.55} />
      <path d={`M 720 ${L} l 10 18 l -14 16 l 18 22 l -14 18 L 700 ${L + 74} Z`} fill="#2a2036" />
      <path d={`M 716 ${L + 8} q 40 -6 70 4 M 712 ${L + 26} q 46 4 82 22 M 708 ${L + 44} q 30 18 52 44`} stroke="#2a2036" strokeWidth={5} fill="none" strokeLinecap="round" />
      <Sign x={CONVO_GEO["unfinished-bridge"].sign.x} y={L + 40} size={42} color="#e9cdb8" o={0.85} spacing={0.12} />
      {[20, 100, 180].map((x) => <rect key={x} x={x} y={L - 104} width={12} height={104} fill="#2a2036" />)}
      <rect x={10} y={L - 108} width={190} height={10} fill="#2a2036" />
      <rect x={10} y={L - 62} width={190} height={8} fill="#2a2036" />
    </>
  );
};
const BridgeFront: React.FC<{ t: number }> = ({ t }) => (
  <>
    <g filter="url(#cvBlur30)" opacity={0.5}>
      <ellipse cx={(t * 14) % 1600 - 260} cy={1560} rx={420} ry={90} fill="#f2e3ea" />
      <ellipse cx={(t * 11 + 800) % 1600 - 260} cy={1700} rx={460} ry={100} fill="#e9d6df" />
    </g>
    <path d="M -40 1920 Q 120 1740 420 1800 L 520 1920 Z" fill="#1d1426" filter="url(#cvBlur6)" />
    <Reeds side="L" t={t} c="#2a1f34" y0={1180} n={7} />
    <Vignette />
  </>
);

// ── 03 roof of the dead bus: an abandoned coach half-sunk in the plain under the Milky Way ────────────────────────────────
const BusBack: React.FC<{ t: number }> = ({ t }) => {
  const L = CONVO_GEO["dead-bus"].ledge;
  return (
    <>
      <defs>
        <linearGradient id="cvBusSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#02020f" />
          <stop offset="0.3" stopColor="#0a1442" />
          <stop offset="0.45" stopColor="#1d225a" />
          <stop offset="0.55" stopColor="#3b3470" />
          <stop offset="0.62" stopColor="#7a6290" />
          <stop offset="0.7" stopColor="#5a3f62" />
          <stop offset="1" stopColor="#120a22" />
        </linearGradient>
        <linearGradient id="cvBusBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5d6c69" />
          <stop offset="1" stopColor="#3e4a49" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={W} height={H} fill="url(#cvBusSky)" />
      {/* the Milky Way: a soft diagonal band with a dark dust lane */}
      <g transform="rotate(-58 640 640)">
        <ellipse cx={640} cy={640} rx={900} ry={150} fill="#b9a9d6" opacity={0.28} filter="url(#cvBlur30)" />
        <ellipse cx={640} cy={640} rx={820} ry={60} fill="#e6dcf5" opacity={0.3} filter="url(#cvBlur14)" />
        <ellipse cx={620} cy={660} rx={600} ry={22} fill="#1a1236" opacity={0.45} filter="url(#cvBlur14)" />
      </g>
      <Stars n={170} y0={0} y1={1150} t={t} seed={5} />
      {(() => {
        const u = (t % 9) / 0.9; // a shooting star crosses the sky in 0.9 s, every 9 s
        if (u > 1) return null;
        const x = 960 - 520 * u, y = 160 + 260 * u;
        return <path d={`M ${x} ${y} l 120 -60`} stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={Math.sin(Math.PI * u)} />;
      })()}
      {/* the far plain and a mirror-still pool */}
      <path d="M 0 1250 Q 300 1200 620 1240 T 1080 1220 L 1080 1920 L 0 1920 Z" fill="#3e2b52" />
      <rect x={0} y={1300} width={W} height={70} fill="#c58f7a" opacity={0.25} filter="url(#cvBlur14)" />
      {/* the bus, nose-down a few degrees, its lights still glowing */}
      <g transform={`rotate(-2.2 560 ${L + 140})`}>
        <rect x={140} y={L} width={840} height={300} rx={34} fill="url(#cvBusBody)" />
        <rect x={140} y={L} width={840} height={10} rx={5} fill="#a9b5b2" opacity={0.6} />
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={190 + i * 128} y={L + 48} width={108} height={100} rx={8} fill="#f6c862" opacity={0.92 + 0.05 * Math.sin(t * 3 + i)} />
        ))}
        {[0, 1, 2, 3, 4].map((i) => <rect key={`r${i}`} x={190 + i * 128} y={L + 64} width={108} height={4} fill="#d88c3a" opacity={0.7} />)}
        <rect x={840} y={L + 40} width={110} height={118} rx={10} fill="#1b2a3c" />
        <path d={`M 880 ${L + 60} l 22 40 l -14 22 M 902 ${L + 100} l 30 -10`} stroke="#c9d6e6" strokeWidth={2.5} fill="none" opacity={0.8} />
        <rect x={140} y={L + 178} width={840} height={14} fill="#c0602e" />
        <Sign x={CONVO_GEO["dead-bus"].sign.x} y={L + 238} size={52} color="#ebe3cf" o={0.92} spacing={0.04} />
        <circle cx={940} cy={L + 236} r={14} fill="#e9efe8" opacity={0.85} />
      </g>
      {/* the plain swallows the wheels */}
      <path d={`M 0 ${L + 292} Q 320 ${L + 268} 600 ${L + 300} T 1080 ${L + 284} L 1080 1920 L 0 1920 Z`} fill="#2b1d40" />
      <path d={`M 0 ${L + 470} Q 400 ${L + 420} 1080 ${L + 480} L 1080 1920 L 0 1920 Z`} fill="#1a1029" />
      <g filter="url(#cvBlur14)" opacity={0.3}>
        {[0, 1].map((i) => <ellipse key={i} cx={((t * (18 + i * 10) + i * 600) % 1700) - 300} cy={L + 300 + i * 40} rx={380} ry={24} fill="#b99ac8" />)}
      </g>
    </>
  );
};
const BusFront: React.FC<{ t: number }> = ({ t }) => (
  <>
    <path d="M -60 1920 Q 300 1700 760 1820 Q 1000 1860 1140 1800 L 1140 1920 Z" fill="#07030f" />
    <Reeds side="L" t={t} c="#1a1026" y0={1020} />
    <Reeds side="R" t={t} c="#1a1026" y0={1060} seed={6} />
    <Vignette />
  </>
);

// ── 04 the lamplit stepwell: an old stepped well at night, seen through an arched opening, candles on the water ───────────
const STEP_ARCH = "M 92 1920 L 92 300 Q 92 200 300 150 Q 480 110 540 30 Q 600 110 780 150 Q 988 200 988 300 L 988 1920 Z";
const StepwellBack: React.FC<{ t: number }> = ({ t }) => {
  const L = CONVO_GEO.stepwell.ledge;
  return (
    <>
      <defs>
        <clipPath id="cvArch"><path d={STEP_ARCH} /></clipPath>
        <linearGradient id="cvStepWall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8890ab" />
          <stop offset="0.5" stopColor="#5b6384" />
          <stop offset="1" stopColor="#262c45" />
        </linearGradient>
        <linearGradient id="cvStepWater" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c3349" />
          <stop offset="1" stopColor="#0b0f1e" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={W} height={H} fill="#000" />
      <g clipPath="url(#cvArch)">
        <rect x={0} y={0} width={W} height={H} fill="url(#cvStepWall)" />
        {/* night sky and the far pavilion through the top */}
        <rect x={0} y={0} width={W} height={330} fill="#1e2b5c" />
        <Stars n={30} y0={60} y1={300} t={t} seed={9} o={0.8} />
        {[200, 330, 470, 610, 750].map((x, i) => (
          <path key={x} d={`M ${x} 330 L ${x} ${i === 2 ? 170 : 230} Q ${x + 40} ${i === 2 ? 120 : 190} ${x + 80} ${i === 2 ? 170 : 230} L ${x + 80} 330 Z`} fill={i === 2 ? "#3f5a9e" : "#2c3f78"} />
        ))}
        <rect x={0} y={322} width={W} height={10} fill="#b9c0d6" opacity={0.6} />
        {/* the stepped walls: rows of little stairs, lit from below */}
        {Array.from({ length: 9 }, (_, row) => {
          const y = 340 + row * 104;
          const off = (row % 2) * 70;
          return (
            <g key={row}>
              <rect x={0} y={y} width={W} height={6} fill="#c6cbe0" opacity={0.45} />
              {Array.from({ length: 9 }, (_, c) => {
                const x = -60 + off + c * 140;
                return (
                  <g key={c}>
                    <path d={`M ${x} ${y + 8} h 110 v 92 h -18 v -18 h -18 v -18 h -18 v -18 h -18 v -18 h -18 v -20 Z`} fill="#3a4263" opacity={0.85} />
                    <path d={`M ${x} ${y + 8} h 110`} stroke="#9aa3c2" strokeWidth={3} opacity={0.5} />
                  </g>
                );
              })}
            </g>
          );
        })}
        {/* the carved CoachFlow tablet above the two */}
        <rect x={CONVO_GEO.stepwell.sign.x - 190} y={CONVO_GEO.stepwell.sign.y - 46} width={380} height={92} rx={8} fill="#2c3352" stroke="#aab2cf" strokeWidth={3} />
        <Sign x={CONVO_GEO.stepwell.sign.x} y={CONVO_GEO.stepwell.sign.y + 3} size={54} color="#e6e9f5" spacing={0.06} />
        <Glow x={540} y={L - 40} r={260} o={0.7} />
        {/* the ledge and the water below with floating lamps */}
        <rect x={0} y={L} width={W} height={50} fill="#4a5375" />
        <rect x={0} y={L} width={W} height={5} fill="#d4d9ea" opacity={0.55} />
        <rect x={0} y={L + 50} width={W} height={H - L - 50} fill="url(#cvStepWater)" />
        <ellipse cx={680 + 4 * Math.sin(t * 1.1)} cy={L + 300} rx={64 + 3 * Math.sin(t * 1.7)} ry={34} fill="#f3f4ff" opacity={0.85 + 0.1 * Math.sin(t * 2.3)} />
        {[0, 1, 2].map((i) => <rect key={i} x={600 - i * 30 + 14 * Math.sin(t * 0.9 + i)} y={L + 350 + i * 24} width={160 + i * 60} height={4} fill="#c7cbe4" opacity={0.35 + 0.2 * Math.sin(t * 1.4 + i)} />)}
        {Array.from({ length: 26 }, (_, i) => {
          const x = 130 + rnd(i * 3 + 2) * 820;
          const y = L + 110 + rnd(i * 5 + 1) * 520;
          const s = 0.7 + ((y - L) / 600) * 0.9;
          const bob = 3 * Math.sin(t * 1.3 + i);
          return (
            <g key={i}>
              <path d={`M ${x} ${y + 10 + bob} v ${30 * s}`} stroke="#ffbf66" strokeWidth={3 * s} opacity={0.35} strokeDasharray="6 6" />
              <Candle x={x} y={y + bob} t={t} s={s} seed={i} glow={0.9} />
            </g>
          );
        })}
      </g>
    </>
  );
};
const StepwellFront: React.FC = () => (
  <>
    <path d={STEP_ARCH} fill="none" stroke="#1a2240" strokeWidth={10} />
    <Vignette />
  </>
);

// ── 05 the last lamp in the snow: a bench under one street lamp at the edge of a pine wood ────────────────────────────────
const SnowBack: React.FC<{ t: number }> = ({ t }) => {
  const L = CONVO_GEO["snow-lamp"].ledge;
  return (
    <>
      <defs>
        <linearGradient id="cvSnowSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#020617" />
          <stop offset="0.25" stopColor="#0c2243" />
          <stop offset="0.5" stopColor="#1b3a64" />
          <stop offset="0.7" stopColor="#2c4a72" />
        </linearGradient>
        <linearGradient id="cvSnowGround" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c7dbee" />
          <stop offset="0.5" stopColor="#8eaccb" />
          <stop offset="1" stopColor="#5f7fa1" />
        </linearGradient>
        <linearGradient id="cvCone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe6a3" stopOpacity={0.5} />
          <stop offset="1" stopColor="#ffe6a3" stopOpacity={0.05} />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={W} height={H} fill="url(#cvSnowSky)" />
      {/* the moon over the wood (#21: "look up... the moon"), drawn behind the drifting cloud */}
      <circle cx={700} cy={330} r={150} fill="#dbe7ff" opacity={0.16 + 0.03 * Math.sin(t * 0.5)} filter="url(#cvBlur30)" />
      <circle cx={700} cy={330} r={62} fill="#f3f6ff" />
      {[[-18, -14, 12], [16, 10, 9], [-6, 22, 6], [22, -20, 5]].map(([dx, dy, r], i) => (
        <circle key={i} cx={700 + dx} cy={330 + dy} r={r} fill="#d5deef" opacity={0.7} />
      ))}
      <g filter="url(#cvBlur30)" opacity={0.4}>
        {[330, 520, 700].map((y, i) => <ellipse key={i} cx={540 + 180 * Math.sin(t * 0.11 + i)} cy={y} rx={640} ry={60} fill="#4a6a92" />)}
      </g>
      {/* three layers of pines, far to near */}
      {[
        { c: "#2b4a70", y: 1300, h: 420, n: 10, s: 1 },
        { c: "#173356", y: 1330, h: 560, n: 7, s: 4 },
        { c: "#0b1f3b", y: 1360, h: 760, n: 4, s: 7 },
      ].map((l, j) => (
        <g key={j}>
          {Array.from({ length: l.n }, (_, i) => {
            const x = rnd(i * 13 + l.s) * W;
            if (j === 2 && x > 380 && x < 820) return null;
            const h = l.h * (0.75 + 0.35 * rnd(i + l.s));
            const w = h * 0.36;
            return (
              <g key={i}>
                {[0, 1, 2, 3].map((k) => (
                  <polygon key={k} points={`${x},${l.y - h + k * h * 0.2} ${x - w * (0.45 + k * 0.18)},${l.y - h * 0.45 + k * h * 0.15} ${x + w * (0.45 + k * 0.18)},${l.y - h * 0.45 + k * h * 0.15}`} fill={l.c} />
                ))}
                <rect x={x - 8} y={l.y - h * 0.1} width={16} height={h * 0.12} fill={l.c} />
              </g>
            );
          })}
        </g>
      ))}
      {/* the lamp's cone of light over the bench */}
      <polygon points={`770,610 820,610 1010,1330 330,1330`} fill="url(#cvCone)" opacity={flick(t, 3)} />
      <rect x={0} y={1310} width={W} height={H - 1310} fill="url(#cvSnowGround)" />
      <path d="M 0 1330 Q 300 1290 600 1320 T 1080 1300 L 1080 1380 L 0 1380 Z" fill="#dbe8f4" />
      <ellipse cx={560} cy={1440} rx={360} ry={70} fill="#fff2c4" opacity={0.3} filter="url(#cvBlur30)" />
      {/* the street lamp */}
      <rect x={936} y={540} width={16} height={860} fill="#0d1628" />
      <path d="M 944 548 Q 944 500 900 500 L 800 500 Q 786 500 786 516 L 786 536" stroke="#0d1628" strokeWidth={14} fill="none" />
      <path d="M 744 560 Q 786 512 828 560 Z" fill="#0d1628" />
      <ellipse cx={786} cy={562} rx={40} ry={10} fill="#fff6d6" />
      <circle cx={786} cy={566} r={90} fill="#ffe9a8" opacity={0.35 * flick(t, 3)} filter="url(#cvBlur14)" />
      <ellipse cx={944} cy={1398} rx={40} ry={10} fill="#e6eef8" />
      {/* the bench: snow on the seat, a brass plate on the front rail */}
      <rect x={250} y={L} width={620} height={18} rx={4} fill="#1a2236" />
      <path d={`M 252 ${L + 2} Q 560 ${L - 14} 868 ${L + 2}`} stroke="#f2f6fb" strokeWidth={8} fill="none" strokeLinecap="round" />
      <rect x={262} y={L + 26} width={596} height={26} rx={4} fill="#1a2236" />
      {[290, 830].map((x) => <rect key={x} x={x - 8} y={L + 18} width={16} height={128} fill="#1a2236" />)}
      <rect x={CONVO_GEO["snow-lamp"].sign.x - 150} y={L + 18} width={300} height={44} rx={6} fill="#b98b3e" stroke="#e2c27a" strokeWidth={2} />
      <Sign x={CONVO_GEO["snow-lamp"].sign.x} y={L + 41} size={36} color="#1b1407" spacing={0.06} />
      {/* blue shadows of the two on the snow */}
      <g opacity={0.35} filter="url(#cvBlur6)">
        <ellipse cx={420} cy={L + 230} rx={110} ry={26} fill="#2a4566" />
        <ellipse cx={680} cy={L + 230} rx={110} ry={26} fill="#2a4566" />
      </g>
    </>
  );
};
const SnowFront: React.FC<{ t: number }> = ({ t }) => (
  <>
    <g filter="url(#cvBlur14)" opacity={0.85}>
      <path d="M -20 110 Q 300 80 640 360" stroke="#061224" strokeWidth={22} fill="none" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d={`M ${30 + i * 48} ${110 + i * 20} q ${10 + 6 * Math.sin(t * 0.7 + i)} 70 ${-6 + 8 * Math.sin(t * 0.5 + i)} ${120 + rnd(i) * 80}`} stroke="#061224" strokeWidth={14} fill="none" strokeLinecap="round" />
      ))}
    </g>
    {/* falling snow: small sharp flakes and big soft near ones */}
    {Array.from({ length: 90 }, (_, i) => {
      const speed = 40 + rnd(i * 3) * 70;
      const big = i % 9 === 0;
      const x = (rnd(i * 7) * W + 30 * Math.sin(t * 0.6 + i)) % W;
      const y = ((rnd(i * 5) * H + t * speed * (big ? 1.6 : 1)) % (H + 40)) - 20;
      return <circle key={i} cx={x} cy={y} r={big ? 9 : 2 + 2.5 * rnd(i)} fill="#fff" opacity={big ? 0.35 : 0.85} filter={big ? "url(#cvBlur6)" : undefined} />;
    })}
    <Vignette />
  </>
);

// ── 06 above the sleeping city: the catwalk of a water tower at dusk ──────────────────────────────────────────────────────
const TowerBack: React.FC<{ t: number }> = ({ t }) => {
  const L = CONVO_GEO["water-tower"].ledge;
  const beacon = 0.5 + 0.5 * Math.sin(t * 2.4);
  return (
    <>
      <defs>
        <linearGradient id="cvDusk" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#070123" />
          <stop offset="0.22" stopColor="#2a1148" />
          <stop offset="0.38" stopColor="#5c2668" />
          <stop offset="0.55" stopColor="#b34f78" />
          <stop offset="0.66" stopColor="#e86f6e" />
          <stop offset="0.74" stopColor="#ffab7c" />
          <stop offset="0.8" stopColor="#8c3e62" />
          <stop offset="1" stopColor="#2a0e32" />
        </linearGradient>
        <linearGradient id="cvTank" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c86e64" />
          <stop offset="0.35" stopColor="#7b3a5a" />
          <stop offset="1" stopColor="#3a1a40" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={W} height={H} fill="url(#cvDusk)" />
      <Stars n={110} y0={0} y1={700} t={t} seed={13} />
      <circle cx={((t * 34) % 1400) - 160} cy={300 - 0.04 * ((t * 34) % 1400)} r={4} fill={Math.floor(t * 1.5) % 2 ? "#ff6a5a" : "#ffffff"} opacity={0.9} />
      <g filter="url(#cvBlur14)" opacity={0.4}>
        <ellipse cx={240 + 140 * Math.sin(t * 0.1)} cy={560} rx={420} ry={20} fill="#d58aa8" />
        <ellipse cx={840 - 140 * Math.sin(t * 0.09)} cy={640} rx={380} ry={18} fill="#e0a0b0" />
      </g>
      {/* the skyline with lit windows */}
      {Array.from({ length: 16 }, (_, i) => {
        const x = i * 72 - 20;
        const h = 160 + rnd(i * 3 + 1) * 260;
        const top = 1560 - h;
        return (
          <g key={i}>
            <rect x={x} y={top} width={64} height={H - top} fill={i % 2 ? "#5e2a58" : "#6f3260"} opacity={0.9} />
            {Array.from({ length: 6 }, (_, k) => {
              const on = rnd(i * 17 + k) > 0.45;
              return on ? <rect key={k} x={x + 10 + (k % 2) * 26} y={top + 20 + Math.floor(k / 2) * 40} width={8} height={10} fill="#ffcf85" opacity={0.75} /> : null;
            })}
          </g>
        );
      })}
      <rect x={0} y={1440} width={W} height={120} fill="#ff9a7a" opacity={0.18} filter="url(#cvBlur14)" />
      {/* legs and bracing down to the street */}
      <g stroke="#221030" strokeLinecap="round">
        <path d={`M 340 ${L + 20} L 230 1960 M 740 ${L + 20} L 850 1960 M 470 ${L + 20} L 440 1960 M 610 ${L + 20} L 640 1960`} strokeWidth={20} />
        {[0, 1, 2].map((i) => {
          const y0 = L + 140 + i * 230, y1 = y0 + 230;
          const xl = (y: number) => 340 - ((y - L - 20) / (1960 - L - 20)) * 110;
          const xr = (y: number) => 740 + ((y - L - 20) / (1960 - L - 20)) * 110;
          return <path key={i} d={`M ${xl(y0)} ${y0} L ${xr(y1)} ${y1} M ${xr(y0)} ${y0} L ${xl(y1)} ${y1} M ${xl(y0)} ${y0} L ${xr(y0)} ${y0}`} strokeWidth={8} />;
        })}
      </g>
      {/* the tank, its roof, the beacon */}
      <rect x={300} y={640} width={480} height={L - 640} fill="url(#cvTank)" />
      {[760, 880, 1000].map((y) => <rect key={y} x={300} y={y} width={480} height={4} fill="#2a1236" opacity={0.6} />)}
      <polygon points={`270,650 540,470 810,650`} fill="#4a2048" />
      <polygon points={`270,650 540,470 540,650`} fill="#8a4060" opacity={0.6} />
      <rect x={536} y={410} width={8} height={64} fill="#2a1236" />
      <circle cx={540} cy={406} r={10} fill="#ff4b3a" opacity={0.5 + 0.5 * beacon} />
      <circle cx={540} cy={406} r={36} fill="#ff4b3a" opacity={0.25 * beacon} filter="url(#cvBlur6)" />
      <Sign x={CONVO_GEO["water-tower"].sign.x} y={CONVO_GEO["water-tower"].sign.y} size={72} color="#f6d9cf" o={0.88} spacing={0.04} />
      {/* the catwalk with railings at both ends */}
      <rect x={140} y={L} width={800} height={22} fill="#1c0b26" />
      <rect x={140} y={L} width={800} height={4} fill="#ffb98e" opacity={0.5} />
      {[150, 860].map((x) => (
        <g key={x} stroke="#1c0b26" strokeWidth={8} fill="none">
          <path d={`M ${x} ${L} V ${L - 92} H ${x + 72} V ${L}`} />
          <path d={`M ${x} ${L - 46} H ${x + 72}`} />
        </g>
      ))}
    </>
  );
};
const TowerFront: React.FC<{ t: number }> = ({ t }) => (
  <>
    {/* power lines and city bokeh in the foreground */}
    <path d="M -20 1500 Q 540 1640 1100 1480" stroke="#1a0a1e" strokeWidth={6} fill="none" filter="url(#cvBlur2)" />
    <path d="M -20 1560 Q 540 1720 1100 1560" stroke="#1a0a1e" strokeWidth={5} fill="none" filter="url(#cvBlur2)" />
    {Array.from({ length: 22 }, (_, i) => {
      const x = rnd(i * 3 + 4) * W;
      const y = 1640 + rnd(i * 7) * 280;
      const r = 26 + rnd(i * 11) * 40;
      const c = ["#ffb36b", "#ff8a8a", "#c48dff", "#ffd18a"][i % 4];
      return <circle key={i} cx={x} cy={y} r={r} fill={c} opacity={0.22 + 0.1 * Math.sin(t * 0.8 + i)} filter="url(#cvBlur6)" />;
    })}
    <Vignette />
  </>
);

// ── 07 rocks below the lighthouse: a night sea, the beam sweeping over two on a rock ──────────────────────────────────────
const LighthouseBack: React.FC<{ t: number }> = ({ t }) => {
  const L = CONVO_GEO.lighthouse.ledge;
  const sweep = Math.sin(t * 0.35); // the beam swings slowly across the sky
  const bx = 820, by = 500;
  const ang = -168 + 14 * sweep;
  const reach = 1300;
  const a1 = ((ang - 6) * Math.PI) / 180, a2 = ((ang + 6) * Math.PI) / 180;
  return (
    <>
      <defs>
        <linearGradient id="cvNightSea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#010309" />
          <stop offset="0.15" stopColor="#0f2a35" />
          <stop offset="0.3" stopColor="#3e6062" />
          <stop offset="0.42" stopColor="#163f4d" />
          <stop offset="0.6" stopColor="#1f5160" />
          <stop offset="0.75" stopColor="#0b2530" />
          <stop offset="1" stopColor="#01060a" />
        </linearGradient>
        <linearGradient id="cvBeam" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#fff6d0" stopOpacity={0.75} />
          <stop offset="1" stopColor="#fff6d0" stopOpacity={0} />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={W} height={H} fill="url(#cvNightSea)" />
      <g filter="url(#cvBlur30)" opacity={0.45}>
        {[260, 420, 700].map((y, i) => <ellipse key={i} cx={540 + 200 * Math.sin(t * 0.12 + i)} cy={y} rx={640} ry={50} fill="#4d6f72" />)}
      </g>
      <polygon points={`${bx},${by} ${bx + reach * Math.cos(a1)},${by + reach * Math.sin(a1)} ${bx + reach * Math.cos(a2)},${by + reach * Math.sin(a2)}`} fill="url(#cvBeam)" filter="url(#cvBlur6)" />
      <circle cx={bx} cy={by} r={170} fill="#fff3c4" opacity={0.18} filter="url(#cvBlur30)" />
      {/* the island and the lighthouse */}
      <path d="M 620 1120 Q 700 1060 860 1060 Q 1040 1070 1100 1160 L 1100 1240 L 620 1240 Z" fill="#071a22" />
      <polygon points={`760,560 880,560 905,1090 735,1090`} fill="#e9eef0" />
      {[[640, 760], [880, 980]].map(([y0, y1], i) => {
        const w0 = 120 + ((y0 - 560) / 530) * 50, w1 = 120 + ((y1 - 560) / 530) * 50;
        return <polygon key={i} points={`${820 - w0 / 2},${y0} ${820 + w0 / 2},${y0} ${820 + w1 / 2},${y1} ${820 - w1 / 2},${y1}`} fill="#c0393b" />;
      })}
      <polygon points={`820,560 880,560 905,1090 820,1090`} fill="#000" opacity={0.18} />
      <rect x={740} y={540} width={160} height={22} fill="#2b3a40" />
      <rect x={764} y={450} width={112} height={92} rx={4} fill="#fff1b8" opacity={0.95} />
      {[0, 1, 2].map((i) => <rect key={i} x={784 + i * 30} y={456} width={8} height={80} fill="#4a4a3a" opacity={0.6} />)}
      <path d="M 754 452 Q 820 400 886 452 Z" fill="#1f2a30" />
      {/* the sea: slow wave lines */}
      {Array.from({ length: 12 }, (_, i) => {
        const y = 1150 + i * 34;
        const ph = t * 0.8 + i * 0.7;
        const d = Array.from({ length: 12 }, (_, k) => `${k === 0 ? "M" : "L"} ${k * 100 - 40} ${y + 8 * Math.sin(ph + k * 0.9)}`).join(" ");
        return <path key={i} d={d} stroke="#9fc3cc" strokeWidth={2} fill="none" opacity={0.25} />;
      })}
      {/* the near rock the two sit on */}
      <path d={`M -40 ${L + 10} Q 200 ${L - 30} 540 ${L - 6} Q 860 ${L + 10} 1120 ${L + 120} L 1120 1920 L -40 1920 Z`} fill="#06141b" />
      <path d={`M 80 ${L + 150} l 160 -60 l 140 40 M 300 ${L + 300} l 220 -30 l 120 60`} stroke="#1f4a58" strokeWidth={4} fill="none" opacity={0.7} />
      {/* the CoachFlow signpost on the rock */}
      <rect x={CONVO_GEO.lighthouse.sign.x - 6} y={CONVO_GEO.lighthouse.sign.y - 10} width={12} height={L + 40 - CONVO_GEO.lighthouse.sign.y} fill="#2b2117" />
      <rect x={CONVO_GEO.lighthouse.sign.x - 118} y={CONVO_GEO.lighthouse.sign.y - 38} width={236} height={64} rx={6} fill="#5a4330" stroke="#2b2117" strokeWidth={4} transform={`rotate(-3 ${CONVO_GEO.lighthouse.sign.x} ${CONVO_GEO.lighthouse.sign.y})`} />
      <g transform={`rotate(-3 ${CONVO_GEO.lighthouse.sign.x} ${CONVO_GEO.lighthouse.sign.y})`}>
        <Sign x={CONVO_GEO.lighthouse.sign.x} y={CONVO_GEO.lighthouse.sign.y - 4} size={40} color="#f3e6cc" />
      </g>
    </>
  );
};
const LighthouseFront: React.FC<{ t: number }> = ({ t }) => (
  <>
    {/* spray off the rock edge */}
    {Array.from({ length: 40 }, (_, i) => {
      const ph = (t * 0.5 + rnd(i)) % 1;
      const x = 700 + rnd(i * 3) * 300;
      const y = 1330 - 90 * Math.sin(Math.PI * ph) * rnd(i * 5) + 40 * rnd(i * 7);
      return <circle key={i} cx={x} cy={y} r={2 + 2 * rnd(i * 9)} fill="#dff2f6" opacity={0.6 * Math.sin(Math.PI * ph)} />;
    })}
    <Vignette />
  </>
);

// ── 08 where the railway ends: a single track running into a sunset over flooded flats ───────────────────────────────────
const RailwayBack: React.FC<{ t: number }> = ({ t }) => {
  const L = CONVO_GEO["railway-end"].ledge;
  const vx = 540, vy = 1010;
  const along = (u: number, side: -1 | 1) => [vx + side * (12 + u * 380), vy + u * (1960 - vy)] as const; // u 0 = horizon → 1 bottom
  return (
    <>
      <defs>
        <linearGradient id="cvRailSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1e2654" />
          <stop offset="0.16" stopColor="#5e5486" />
          <stop offset="0.3" stopColor="#c595b5" />
          <stop offset="0.42" stopColor="#ffbfbd" />
          <stop offset="0.5" stopColor="#ffd6b2" />
          <stop offset="0.53" stopColor="#ffe2b8" />
          <stop offset="0.62" stopColor="#f2b2b0" />
          <stop offset="0.75" stopColor="#9f6f9c" />
          <stop offset="1" stopColor="#1c0820" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={W} height={H} fill="url(#cvRailSky)" />
      {/* sun rays fanning up from the horizon */}
      <g opacity={0.14 + 0.03 * Math.sin(t * 0.4)}>
        {[-3, -2, -1, 1, 2, 3].map((i) => (
          <polygon key={i} points={`${vx},${vy} ${vx + i * 260 - 50},-40 ${vx + i * 260 + 50},-40`} fill="#fff" />
        ))}
      </g>
      <g filter="url(#cvBlur14)" opacity={0.55}>
        {[220, 360, 520, 660].map((y, i) => <ellipse key={i} cx={540 + 220 * Math.sin(t * 0.1 + i * 2)} cy={y} rx={560} ry={18} fill="#ffe0e6" />)}
      </g>
      <Birds pts={[[350, 560], [430, 610]]} t={t} c="#4a3a66" />
      <circle cx={vx} cy={vy - 30} r={140} fill="#fff4dc" opacity={0.4} filter="url(#cvBlur30)" />
      <circle cx={vx} cy={vy - 22} r={44} fill="#fffaf0" />
      {/* the far land strips and their reflections */}
      <path d={`M 0 ${vy} Q 180 ${vy - 14} 380 ${vy} Z`} fill="#6c4d72" />
      <path d={`M 700 ${vy} Q 900 ${vy - 14} 1080 ${vy} Z`} fill="#6c4d72" />
      <rect x={0} y={vy} width={W} height={4} fill="#fff0d8" opacity={0.6} />
      {Array.from({ length: 8 }, (_, i) => {
        const y = vy + 16 + i * 22;
        const dx = 26 * Math.sin(t * 0.8 + i * 1.3);
        return <path key={i} d={`M ${60 + dx} ${y} h ${180 - i * 10} M ${800 - dx} ${y + 6} h ${180 - i * 10}`} stroke="#fff4e2" strokeWidth={2} opacity={0.3 + 0.15 * Math.sin(t * 1.6 + i)} />;
      })}
      {/* telegraph poles and sagging wires on both sides */}
      {([-1, 1] as const).map((s) => (
        <g key={s} stroke="#3b2b4c" strokeWidth={5} fill="none">
          {[0, 1].map((k) => {
            const x = vx + s * (420 - k * 160), top = vy - 190 + k * 80, base = vy - 10;
            return (
              <g key={k}>
                <path d={`M ${x} ${top} V ${base}`} />
                <path d={`M ${x - 22} ${top + 14} H ${x + 22}`} />
              </g>
            );
          })}
          <path d={`M ${vx + s * 420} ${vy - 176} Q ${vx + s * 340} ${vy - 120} ${vx + s * 260} ${vy - 96}`} strokeWidth={2.5} />
          <path d={`M ${vx + s * 420} ${vy - 176} Q ${vx + s * 520} ${vy - 140} ${vx + s * 600} ${vy - 200}`} strokeWidth={2.5} />
        </g>
      ))}
      {/* sleepers and rails to the vanishing point */}
      {Array.from({ length: 30 }, (_, i) => {
        const u = (i / 29) ** 2.1;
        const [x0, y] = along(u, -1);
        const [x1] = along(u, 1);
        const th = 3 + u * 26;
        return <rect key={i} x={x0 - 18 * u} y={y} width={x1 - x0 + 36 * u} height={th} fill="#5a3450" opacity={0.95} />;
      })}
      {([-1, 1] as const).map((s) => {
        const [xa, ya] = along(0, s);
        const [xb, yb] = along(1, s);
        return <path key={s} d={`M ${xa} ${ya} L ${xb} ${yb}`} stroke="#3a2140" strokeWidth={14} strokeLinecap="round" />;
      })}
      {([-1, 1] as const).map((s) => {
        const [xa, ya] = along(0, s);
        const [xb, yb] = along(1, s);
        return <path key={`h${s}`} d={`M ${xa} ${ya} L ${xb} ${yb}`} stroke="#ffd7c0" strokeWidth={3} opacity={0.55} />;
      })}
      {/* the station board on two posts beside the track */}
      <g>
        {/* the board hangs on two chains from the near telegraph pole's crossbar */}
        {[-110, 110].map((dx) => <path key={dx} d={`M ${CONVO_GEO["railway-end"].sign.x + dx} ${CONVO_GEO["railway-end"].sign.y - 38} L ${CONVO_GEO["railway-end"].sign.x + dx * 0.4} ${CONVO_GEO["railway-end"].sign.y - 100}`} stroke="#3b2b4c" strokeWidth={4} />)}
        <rect x={CONVO_GEO["railway-end"].sign.x - 140} y={CONVO_GEO["railway-end"].sign.y - 106} width={280} height={10} rx={3} fill="#3b2b4c" />
        <rect x={CONVO_GEO["railway-end"].sign.x - 5} y={CONVO_GEO["railway-end"].sign.y - 230} width={10} height={130} fill="#3b2b4c" />
        <rect x={CONVO_GEO["railway-end"].sign.x - 150} y={CONVO_GEO["railway-end"].sign.y - 38} width={300} height={72} rx={6} fill="#f3ead8" stroke="#3b2b4c" strokeWidth={5} />
        <Sign x={CONVO_GEO["railway-end"].sign.x} y={CONVO_GEO["railway-end"].sign.y + 1} size={42} color="#3b2b4c" />
      </g>
      {/* the timber buffer beam the two sit on */}
      <rect x={180} y={L} width={720} height={30} fill="#3a2140" />
      <rect x={180} y={L} width={720} height={4} fill="#ffd7c0" opacity={0.6} />
    </>
  );
};
const RailwayFront: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Reeds side="L" t={t} c="#2b1530" y0={1080} />
    <Reeds side="R" t={t} c="#2b1530" y0={1040} seed={11} />
    <Vignette />
  </>
);

export const ConvoBack: React.FC<{ scene: ConvoScene; t: number }> = ({ scene, t }) => {
  switch (scene) {
    case "fog-boat": return <FogBoatBack t={t} />;
    case "unfinished-bridge": return <BridgeBack t={t} />;
    case "dead-bus": return <BusBack t={t} />;
    case "stepwell": return <StepwellBack t={t} />;
    case "snow-lamp": return <SnowBack t={t} />;
    case "water-tower": return <TowerBack t={t} />;
    case "lighthouse": return <LighthouseBack t={t} />;
    case "railway-end": return <RailwayBack t={t} />;
  }
};

// the lantern (or candle) between the two, then the scene's foreground
export const ConvoFront: React.FC<{ scene: ConvoScene; t: number }> = ({ scene, t }) => {
  const g = CONVO_GEO[scene];
  const light = g.lantern === "lantern" ? <Lantern x={540} y={g.ledge} k={g.k} t={t} /> : g.lantern === "candle" ? <Candle x={540} y={g.ledge} t={t} s={1.6} glow={2.2} /> : null;
  const fg = (() => {
    switch (scene) {
      case "fog-boat": return <FogBoatFront t={t} />;
      case "unfinished-bridge": return <BridgeFront t={t} />;
      case "dead-bus": return <BusFront t={t} />;
      case "stepwell": return <StepwellFront />;
      case "snow-lamp": return <SnowFront t={t} />;
      case "water-tower": return <TowerFront t={t} />;
      case "lighthouse": return <LighthouseFront t={t} />;
      case "railway-end": return <RailwayFront t={t} />;
    }
  })();
  return (
    <>
      {light}
      {fg}
    </>
  );
};

