import React from "react";
import { useCurrentFrame } from "remotion";
import { joints, type Pose } from "../viral/rig";
import { Bubble, Count, Embers, GoldenSpot, Impact, Racer, Smoke, Streaks, Tag } from "./fx";
import { clamp, easeOut, fr, lerp, rgba, smooth, strainOf, winnerIndex, type RaceRacer, type RaceSpec } from "./spec";
import type { LayoutKit, Sfx } from "./kit";

// rope-climb-race: 4–5 colour-coded climbers race up vertical ropes to a finish flag. The surgers shoot ahead early, then
// slip and fall in smoke; the obsessive burns out; the steady one reaches the top and pulls DAY 1 up after them.
const BEAM_Y = 470, GROUND = 1440, SCALE = 0.74, TOP_HIP = BEAM_Y + 200, PULL = 2.3;
const xsFor = (n: number) => (n >= 5 ? [190, 365, 540, 715, 890] : [230, 423, 617, 810]);
const BOTTOM_HIP = GROUND - 156 * SCALE;

// height 0 → 1 (top) of climber i at frame f, before any fall — already climbing on frame 0 (mid-action hook)
const START: Record<string, number> = { surge: 0.1, burnout: 0.08, rookie: 0.03 };
const climb = (r: RaceSpec, x: RaceRacer, f: number): number => {
  const h0 = START[x.role ?? "steady"] ?? 0.06;
  return h0 + (1 - h0) * rawClimb(r, x, f);
};
const rawClimb = (r: RaceSpec, x: RaceRacer, f: number): number => {
  const t = f / 30, fin = r.finish, out = x.out;
  switch (x.role) {
    case "surge": return 0.82 * easeOut(t / Math.max(1, (out ?? fin) - 0.4));
    case "burnout": return 0.66 * Math.pow(clamp(t / (out ?? fin)), 0.9);
    case "rookie": return t < fin + 0.4 ? 0.3 * Math.pow(clamp(t / fin), 1.1) : lerp(0.3, 1, smooth((t - fin - 0.4) / PULL));
    default: return Math.min(1, Math.pow(clamp(t / fin), 1.08));
  }
};
const state = (r: RaceSpec, i: number, f: number) => {
  const x = r.racers[i], xs = xsFor(r.racers.length)[i];
  const out = x.out !== undefined ? fr(x.out) : Infinity, after = f - out;
  const h = climb(r, x, Math.min(f, out));
  const hip = lerp(BOTTOM_HIP, TOP_HIP, h);
  if (after < 0) {
    const ph = h * 46 + i * 0.37, up = Math.sin(ph * Math.PI) > 0;
    const pose: Pose = { x: xs + 6, y: hip, scale: SCALE, torso: 2, head: -8, armF: up ? [176, -4] : [150, -30], armB: up ? [-150, 30] : [-176, 4], legF: [34, 62], legB: [-22, 74] };
    return { pose, h, after, lying: 0, speed: Math.abs(climb(r, x, f) - climb(r, x, f - 3)) * 30 };
  }
  // the fall: drop to the ground (14 frames), then lie there in the smoke
  const t = clamp(after / 14), y = hip + (BOTTOM_HIP + 46 - hip) * t * t, k = smooth((after - 14) / 12);
  const pose: Pose = after < 14
    ? { x: xs + 6 + t * 18, y, scale: SCALE, torso: 18 * t, head: 20 * t, armF: [150, 20], armB: [-140, -20], legF: [20, 40], legB: [-30, 30] }
    : { x: xs + 24, y: lerp(BOTTOM_HIP + 46, GROUND - 26, k), scale: SCALE, torso: lerp(18, 80, k), head: lerp(20, 10, k), armF: [lerp(150, 40, k), 20], armB: [lerp(-140, 70, k), 20], legF: [lerp(20, 96, k), 10], legB: [lerp(-30, 86, k), 6] };
  return { pose, h, after, lying: k, speed: 0 };
};

const Scene: React.FC<{ race: RaceSpec }> = ({ race: r }) => {
  const f = useCurrentFrame();
  const XS = xsFor(r.racers.length), w = winnerIndex(r), fin = fr(r.finish);
  const rookie = r.racers.findIndex((x) => x.role === "rookie");
  const W = state(r, w, f), Wj = joints(W.pose);
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <linearGradient id="rcSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a1e28" /><stop offset="1" stopColor="#181c24" /></linearGradient>
      </defs>
      <rect x={0} y={0} width={1080} height={GROUND} fill="url(#rcSky)" />
      <ellipse cx={540} cy={300} rx={620} ry={260} fill="rgba(190,205,255,0.07)" />
      {/* height marks */}
      {[0.25, 0.5, 0.75].map((m) => { const y = lerp(BOTTOM_HIP, TOP_HIP, m) - 40; return <g key={m}><line x1={120} y1={y} x2={960} y2={y} stroke="#fff" strokeWidth={2} strokeDasharray="6 14" opacity={0.12} /><text x={958} y={y - 8} textAnchor="end" fontFamily="Inter, sans-serif" fontWeight={800} fontSize={26} fill="#fff" opacity={0.18}>{`${m * 100}%`}</text></g>; })}
      {/* beam + finish flag above the winner's rope */}
      <rect x={130} y={BEAM_Y - 16} width={820} height={30} rx={6} fill="#6b5a45" stroke="#2d241a" strokeWidth={3} />
      <line x1={XS[w]} y1={BEAM_Y - 16} x2={XS[w]} y2={BEAM_Y - 96} stroke="#ddd" strokeWidth={5} />
      <path d={`M ${XS[w]} ${BEAM_Y - 96} q 34 ${8 + 6 * Math.sin(f / 5)} 68 0 l 0 36 q -34 ${-8 + 6 * Math.sin(f / 5 + 1)} -68 0 Z`} fill={f >= fin ? "#FFD25A" : "#E8E8E8"}
        style={{ filter: f >= fin ? "drop-shadow(0 0 18px rgba(255,210,90,0.95))" : undefined }} />
      {r.racers.map((x, i) => <line key={i} x1={XS[i]} y1={BEAM_Y} x2={XS[i] + Math.sin(f / 17 + i) * 4} y2={GROUND} stroke="#b89b6e" strokeWidth={7} strokeLinecap="round" />)}
      <rect x={0} y={GROUND} width={1080} height={180} fill="#1c1e23" />
      <line x1={110} y1={GROUND} x2={970} y2={GROUND} stroke="#4a4e56" strokeWidth={3} />
      <GoldenSpot x={XS[w]} y={TOP_HIP + 140} at={fin} top={BEAM_Y - 280} />
      {/* the winner pulls DAY 1 up: a glowing link between their hands */}
      {rookie >= 0 && f > fin + 12 && f < fin + fr(PULL) + 30 && (() => {
        const R = joints(state(r, rookie, f).pose);
        return <line x1={Wj.aB.h[0]} y1={Wj.aB.h[1]} x2={R.aF.h[0]} y2={R.aF.h[1]} stroke={rgba(r.racers[w].color, 0.9)} strokeWidth={6} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 12px ${rgba(r.racers[w].color, 0.95)})` }} />;
      })()}
      {r.racers.map((x, i) => {
        const s = state(r, i, f), out = s.after >= 0, j = joints(s.pose);
        const burn = x.role === "burnout" && !out ? clamp((f - (fr(x.out ?? r.finish) - 150)) / 120) : 0;
        return (
          <g key={i}>
            {x.role === "surge" && !out && <Streaks x={j.hip[0]} y={j.hip[1] + 60} color={x.color} k={clamp(s.speed * 2)} dir={1} seed={i + 4} />}
            <Embers x={j.sh[0]} y={j.sh[1] + 40} k={burn} seed={i + 1} />
            <Racer pose={s.pose} color={x.color} glow={out ? 0 : x.winner && f >= fin ? 1.6 : 0.9} dim={out ? lerp(1, 0.45, s.lying) : 1} groundY={out ? GROUND : undefined} strain={strainOf(r, i, f)} />
            {out && (() => { const h = joints(state(r, i, fr(x.out!) - 1).pose).aF.h; return <Impact x={h[0]} y={h[1]} at={fr(x.out!)} color={x.color} size={0.7} />; })()}
            {out && <Impact x={XS[i]} y={GROUND - 20} at={fr(x.out!) + 14} color={x.color} size={0.9} />}
            {out && <Smoke x={XS[i] + 24} y={GROUND - 10} at={fr(x.out!) + 14} seed={i + 7} scale={1.1} />}
            <Count x={j.head[0]} y={j.head[1] - 46} value={`${Math.round(clamp((BOTTOM_HIP - s.pose.y) / (BOTTOM_HIP - TOP_HIP)) * 100)}%`} color={x.color} size={36} dim={out ? 0.4 : 1} />
            <Tag x={XS[i]} y={GROUND + 46} text={x.name} color={x.color} size={24} dim={out ? 0.45 : 1} maxW={XS.length >= 5 ? 168 : 186} />
            {(x.bubbles ?? []).map((bb, k) => <Bubble key={k} x={j.head[0]} y={j.head[1] - 20} text={bb.text} at={fr(bb.at)} side={XS[i] > 600 ? -1 : 1} />)}
          </g>
        );
      })}
    </svg>
  );
};

export const rope: LayoutKit = {
  Scene,
  pos: (r, i, f) => { const j = joints(state(r, i, f).pose); return { x: xsFor(r.racers.length)[i], y: (j.hip[1] + j.sh[1]) / 2 }; },
  wide: () => ({ x: 540, y: 950 }),
  impacts: (r) => r.racers.filter((x) => x.out !== undefined).flatMap((x) => [fr(x.out!), fr(x.out!) + 14]),
  sfx: (r) => {
    const out: Sfx[] = [];
    r.racers.forEach((x, i) => {
      // a rope grab on every hand switch (until a fall)
      let prev = Math.floor(climb(r, x, 0) * 46 + i * 0.37);
      const end = x.out !== undefined ? fr(x.out) : fr(r.seconds);
      for (let f = 1; f < end; f++) { const k = Math.floor(climb(r, x, f) * 46 + i * 0.37); if (k !== prev) { out.push({ name: "rep", at: f, volume: 0.14 }); prev = k; } }
      if (x.out !== undefined) out.push({ name: "air-whoosh", at: fr(x.out), volume: 0.55 }, { name: "day100-drop", at: fr(x.out), volume: 0.75 }, { name: "crash", at: fr(x.out) + 14, volume: 0.85 });
    });
    out.push({ name: "deep-hit", at: fr(r.finish), volume: 0.85 }, { name: "chime", at: fr(r.finish + PULL + 0.4), volume: 0.6 });
    return out;
  },
};
