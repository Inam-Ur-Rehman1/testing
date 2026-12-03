import React from "react";
import { useCurrentFrame } from "remotion";
import { walk, type Pose, joints } from "../viral/rig";
import { Bubble, Count, GoldenSpot, Impact, Racer, Smoke, Tag } from "./fx";
import { clamp, easeOut, fr, lerp, rgba, smooth, strainOf, winnerIndex, type RaceRacer, type RaceSpec } from "./spec";
import type { LayoutKit, Sfx } from "./kit";

// mountain-climb-race: 3–4 colour-coded climbers race up a dark stormy face with live % counters. The leader hits a
// false peak (the cloud cap hides the real summit until lightning tears it open) and slips back, the storm knocks one
// down, the early leader runs out of gas — and the slow starter comes back to take the summit.
const SCALE = 0.62, SUMMIT = { x: 540, y: 520 }, FALSE_PEAK = { x: 716, y: 842 };
const ROUTES = [
  [[230, 1430], [300, 1300], [280, 1180], [370, 1060], [420, 920], [470, 790], [500, 660], [540, 560]],
  [[430, 1440], [400, 1300], [460, 1160], [430, 1020], [480, 880], [510, 740], [530, 630], [540, 560]],
  [[640, 1440], [680, 1300], [620, 1170], [660, 1030], [610, 900], [585, 765], [560, 640], [540, 560]],
  [[840, 1430], [800, 1300], [850, 1170], [780, 1040], [736, 906], [FALSE_PEAK.x, FALSE_PEAK.y], [650, 760], [600, 650], [540, 560]],
];
const routeFor = (r: RaceSpec, i: number) => (r.racers.length <= 3 ? [ROUTES[0], ROUTES[1], ROUTES[3]][i] : ROUTES[i]);
const lengths = (pts: number[][]) => pts.slice(1).map((p, k) => Math.hypot(p[0] - pts[k][0], p[1] - pts[k][1]));
const at = (pts: number[][], p: number) => {
  const L = lengths(pts), total = L.reduce((a, b) => a + b, 0);
  let d = clamp(p) * total;
  for (let k = 0; k < L.length; k++) { if (d <= L[k]) { const u = d / L[k]; return [lerp(pts[k][0], pts[k + 1][0], u), lerp(pts[k][1], pts[k + 1][1], u)]; } d -= L[k]; }
  return pts[pts.length - 1];
};
const progressOf = (pts: number[][], q: { x: number; y: number }) => {
  const L = lengths(pts), total = L.reduce((a, b) => a + b, 0);
  let d = 0;
  for (let k = 0; k < L.length; k++) { if (pts[k + 1][0] === q.x && pts[k + 1][1] === q.y) return (d + L[k]) / total; d += L[k]; }
  return 0.6;
};

const progress = (r: RaceSpec, i: number, x: RaceRacer, f: number) => {
  const t = f / 30, fin = r.finish, out = x.out, pts = routeFor(r, i);
  const after = out !== undefined ? t - out : -1;
  switch (x.role) {
    case "falsepeak": {
      const fp = progressOf(pts, FALSE_PEAK), reach = r.false_peak ?? (out ?? fin) - 1.4;
      if (t < reach) return fp * (0.07 + 0.93 * easeOut(t / reach));
      return after < 0 ? fp : lerp(fp, fp - 0.2, smooth(after / 1.1));
    }
    case "storm": {
      const p0 = 0.04 + 0.51 * Math.pow(clamp(t / (out ?? fin)), 0.95);
      return after < 0 ? p0 : lerp(0.55, 0.24, smooth(after / 1.2));
    }
    case "surge": return 0.06 + 0.8 * easeOut(Math.min(t, out ?? fin) / (out ?? fin));
    default: return Math.min(1, 0.03 + 0.97 * Math.pow(clamp(t / fin), 1.8)); // comeback: slow start, then overtakes everyone
  }
};
const state = (r: RaceSpec, i: number, f: number) => {
  const x = r.racers[i], pts = routeFor(r, i), p = progress(r, i, x, f);
  const pos = at(pts, p), out = x.out !== undefined && f >= fr(x.out), fin = x.winner && f >= fr(r.finish);
  const peak = x.role === "falsepeak" && r.false_peak !== undefined && f >= fr(r.false_peak) && !out;
  const sitK = out ? smooth((f - fr(x.out!)) / 30) : 0;
  const ph = p * 60;
  let pose: Pose;
  if (fin || peak) {
    const v = smooth((f - fr(fin ? r.finish : r.false_peak!)) / 10);
    pose = { x: pos[0], y: pos[1] - 140 * SCALE, scale: SCALE, torso: -4, head: -10, armF: [lerp(40, 160, v), 8], armB: [lerp(-30, -160, v), -8] };
  } else if (out) {
    pose = { x: pos[0], y: pos[1] - lerp(140, 60, sitK) * SCALE, scale: SCALE, torso: lerp(20, 34, sitK), head: 30 * sitK, armF: [lerp(140, 50, sitK), 40], armB: [lerp(-60, 40, sitK), 40], legF: [lerp(30, 84, sitK), 10], legB: [lerp(-20, 76, sitK), 16] };
  } else {
    pose = { x: pos[0], y: pos[1] - 140 * SCALE, scale: SCALE, torso: 24, head: -14, ...walk(ph, 0.9), armF: [150 + 20 * Math.sin(ph), -10], armB: [110 - 20 * Math.sin(ph), 10] };
  }
  return { pose, p, out, fin, peak };
};

// the cloud cap hides the real summit until the false peak, then lightning tears it open
const capAt = (r: RaceSpec, f: number) => (r.false_peak === undefined ? 0 : 1 - smooth((f - fr(r.false_peak) - 6) / 40));
const strikes = (r: RaceSpec) => [r.false_peak, ...r.racers.filter((x) => x.role === "storm").map((x) => x.out)].filter((t): t is number => t !== undefined).map(fr);

const Scene: React.FC<{ race: RaceSpec }> = ({ race: r }) => {
  const f = useCurrentFrame();
  const cap = capAt(r, f), w = winnerIndex(r), won = f >= fr(r.finish);
  const flash = Math.max(0, ...strikes(r).map((s) => (f >= s && f < s + 8 ? 1 - (f - s) / 8 : 0)));
  const stormX = r.racers.findIndex((x) => x.role === "storm");
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <linearGradient id="mtSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#161a24" /><stop offset="1" stopColor="#1a2130" /></linearGradient>
        <linearGradient id="mtRock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3b3f47" /><stop offset="1" stopColor="#24272d" /></linearGradient>
        <radialGradient id="mtGlow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#FFD25A" stopOpacity="0.9" /><stop offset="1" stopColor="#FFD25A" stopOpacity="0" /></radialGradient>
      </defs>
      <rect x={0} y={0} width={1080} height={1560} fill="url(#mtSky)" />
      <ellipse cx={540} cy={300} rx={620} ry={260} fill="rgba(190,205,255,0.07)" />
      {won && <circle cx={SUMMIT.x} cy={SUMMIT.y - 40} r={220} fill="url(#mtGlow)" opacity={smooth((f - fr(r.finish)) / 20) * 0.6} />}
      <GoldenSpot x={SUMMIT.x} y={SUMMIT.y} at={fr(r.finish)} top={200} />
      <polygon points={`40,1480 160,1240 250,1150 330,1000 420,820 480,650 ${SUMMIT.x},${SUMMIT.y} 600,630 650,750 ${FALSE_PEAK.x},${FALSE_PEAK.y - 16} 762,930 840,1060 920,1220 1040,1480`}
        fill="url(#mtRock)" stroke="#5b616c" strokeWidth={3} />
      {[[300, 1180, 380, 1120], [520, 980, 600, 1040], [700, 1150, 790, 1100], [430, 760, 500, 820]].map(([a, b, c, d], k) => <path key={k} d={`M ${a} ${b} L ${c} ${d}`} stroke="#22252b" strokeWidth={4} />)}
      {r.racers.map((x, i) => <polyline key={i} points={routeFor(r, i).map((p) => p.join(",")).join(" ")} fill="none" stroke={rgba(x.color, 0.16)} strokeWidth={5} strokeDasharray="10 12" />)}
      {/* summit flag */}
      <line x1={SUMMIT.x} y1={SUMMIT.y} x2={SUMMIT.x} y2={SUMMIT.y - 92} stroke="#ddd" strokeWidth={5} />
      <path d={`M ${SUMMIT.x} ${SUMMIT.y - 92} q 34 ${8 + 6 * Math.sin(f / 4)} 66 0 l 0 34 q -32 ${-8 + 6 * Math.sin(f / 4 + 1)} -66 0 Z`} fill={won ? "#FFD25A" : "#E6E6E6"} />
      {/* false-peak marker + cloud cap over the real summit */}
      <text x={FALSE_PEAK.x + 26} y={FALSE_PEAK.y - 24} fontFamily="Inter, sans-serif" fontWeight={800} fontSize={24} fill="#fff" opacity={0.22}>PEAK?</text>
      {cap > 0.01 && [[460, 560, 190, 90], [600, 590, 200, 84], [530, 500, 170, 80], [690, 640, 140, 60]].map(([cx, cy, rx, ry], k) => (
        <ellipse key={k} cx={cx + Math.sin(f / 40 + k) * 14} cy={cy} rx={rx} ry={ry} fill="#2a3240" opacity={0.96 * cap} />
      ))}
      {/* lightning bolt on a strike */}
      {flash > 0 && (() => {
        const tx = stormX >= 0 && fr(r.racers[stormX].out ?? -9) <= f ? at(routeFor(r, stormX), progress(r, stormX, r.racers[stormX], f))[0] : SUMMIT.x + 60;
        return <polyline points={`${tx - 80},390 ${tx - 30},520 ${tx - 60},560 ${tx},720`} fill="none" stroke="#eef4ff" strokeWidth={6} opacity={flash} style={{ filter: "drop-shadow(0 0 16px #cfe0ff)" }} />;
      })()}
      {r.racers.map((x, i) => {
        const s = state(r, i, f), j = joints(s.pose), start = routeFor(r, i)[0];
        return (
          <g key={i}>
            <Racer pose={s.pose} color={x.color} glow={s.out ? 0 : s.fin ? 1.7 : 0.95} dim={s.out ? 0.5 : 1} strain={strainOf(r, i, f)} />
            {s.out && (() => { const jj = joints(state(r, i, fr(x.out!)).pose); return <Impact x={jj.hip[0]} y={jj.hip[1]} at={fr(x.out!)} color={x.color} size={0.7} />; })()}
            {s.out && x.role !== "surge" && <Smoke x={j.hip[0]} y={j.hip[1] + 40} at={fr(x.out!) + 4} seed={i + 2} scale={0.8} />}
            <Count x={j.head[0]} y={j.head[1] - 34} value={`${Math.round(s.p * 100)}%`} color={x.color} size={34} dim={s.out ? 0.4 : 1} />
            <Tag x={start[0]} y={1506} text={x.name} color={x.color} size={23} dim={s.out ? 0.45 : 1} maxW={190} />
            {(x.bubbles ?? []).map((bb, k) => <Bubble key={k} x={j.head[0]} y={j.head[1] - 14} text={bb.text} at={fr(bb.at)} side={j.head[0] > 600 ? -1 : 1} />)}
          </g>
        );
      })}
      {flash > 0 && <rect x={0} y={380} width={1080} height={1180} fill="#dfe8ff" opacity={0.35 * flash} />}
      {won && w >= 0 && <circle cx={SUMMIT.x} cy={SUMMIT.y - 60} r={lerp(40, 160, easeOut((f - fr(r.finish)) / 24))} fill="none" stroke={rgba(r.racers[w].color, 0.7)} strokeWidth={4} opacity={1 - clamp((f - fr(r.finish)) / 40)} />}
    </svg>
  );
};

export const mountain: LayoutKit = {
  Scene,
  pos: (r, i, f) => { const j = joints(state(r, i, f).pose); return { x: j.hip[0], y: (j.hip[1] + j.sh[1]) / 2 }; },
  wide: () => ({ x: 540, y: 960 }),
  weather: (r, f) => ({ kind: "storm", k: 0.85 - 0.6 * smooth((f - fr(r.finish)) / 30) }), // the storm clears as the winner tops out
  impacts: (r) => r.racers.filter((x) => x.out !== undefined).flatMap((x) => [fr(x.out!), fr(x.out!) + 6]),
  sfx: (r) => {
    const out: Sfx[] = [];
    r.racers.forEach((x, i) => {
      let prev = Math.floor(progress(r, i, x, 0) * 30);
      const end = x.out !== undefined ? fr(x.out) : fr(r.finish);
      for (let f = 1; f < end; f++) { const k = Math.floor(progress(r, i, x, f) * 30); if (k > prev) { out.push({ name: "rep", at: f, volume: 0.12 }); prev = k; } }
      if (x.out !== undefined) out.push({ name: "day100-drop", at: fr(x.out), volume: 0.75 }, { name: "crash", at: fr(x.out) + 6, volume: 0.6 });
    });
    strikes(r).forEach((s) => out.push({ name: "thunder", at: s, volume: 0.7 }));
    for (let f = 137; f < fr(r.seconds); f += 150) out.push({ name: "thunder", at: f, volume: 0.3 });
    if (r.false_peak !== undefined) out.push({ name: "air-whoosh", at: fr(r.false_peak), volume: 0.5 });
    out.push({ name: "deep-hit", at: fr(r.finish), volume: 0.85 }, { name: "chime", at: fr(r.finish) + 6, volume: 0.5 });
    return out;
  },
};
