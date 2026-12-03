import React from "react";
import { useCurrentFrame } from "remotion";
import { joints, standY, type Pose } from "../viral/rig";
import { Bubble, GoldenSpot, Impact, Racer, Smoke, Tag } from "./fx";
import { clamp, easeOut, fr, isOut, lerp, rgba, smooth, strainOf, winnerIndex, type Focus, type RaceSpec } from "./spec";
import type { LayoutKit, Sfx } from "./kit";

// barbell-elimination: 4 colour-coded lifters hold a barbell overhead while the weight ticks 60 KG → 240 KG; each one
// cracks and drops it (close-up, callout, crash) until only the ??? lifter is still holding.
const GROUND = 1400, SCALE = 0.84, XS = [250, 430, 610, 790], BAR_HALF = 64;
const kgAt = (r: RaceSpec, f: number) => {
  const c = r.counter ?? { from: 60, to: 240, unit: "KG" };
  const u = clamp(f / fr(r.finish));
  return c.from + (c.to - c.from) * Math.pow(u, 1.15);
};
const shownKg = (r: RaceSpec, f: number) => Math.min(r.counter?.to ?? 240, Math.floor(kgAt(r, f) / 10) * 10);
const strainAt = (r: RaceSpec, f: number) => clamp((kgAt(r, f) - (r.counter?.from ?? 60)) / ((r.counter?.to ?? 240) - (r.counter?.from ?? 60)));

// pose + bar of lifter i at frame f
const lifter = (r: RaceSpec, i: number, f: number) => {
  const x0 = XS[i], racer = r.racers[i], out = racer.out !== undefined ? fr(racer.out) : Infinity;
  const strain = strainAt(r, f), pre = out < Infinity ? clamp((f - (out - 45)) / 45) : 0, after = f >= out ? f - out : -1;
  const trem = (1.2 + 4.5 * strain + 9 * pre) * (after >= 0 ? 0 : 1);
  const jx = Math.sin(f * 1.9 + i * 2.1) * trem, jy = Math.cos(f * 2.3 + i) * trem * 0.4;
  const win = racer.winner && f >= fr(r.finish) ? smooth((f - fr(r.finish)) / 10) : 0;
  const bend = 0.15 + 0.45 * strain + 0.5 * pre;
  let pose: Pose;
  if (after < 0) {
    const arm = 158 - 16 * strain - 20 * pre + 18 * win;
    pose = { x: x0 + jx, y: standY(GROUND, SCALE) + bend * 18 + jy, scale: SCALE, torso: Math.sin(f / 7 + i) * 2 * strain,
      head: -6 + 10 * pre, armF: [arm, 10 - 6 * win], armB: [-arm, -10 + 6 * win], legF: [12 + bend * 8, bend * 26], legB: [-12 - bend * 8, bend * 26] };
  } else {
    const k = smooth(after / 16);
    pose = { x: x0, y: standY(GROUND, SCALE) + lerp(bend * 18, 62, k), scale: SCALE, torso: lerp(0, 24, k), head: lerp(0, 26, k),
      armF: [lerp(140, 30, k), lerp(10, 40, k)], armB: [lerp(-140, -10, k), lerp(-10, 30, k)], legF: [lerp(14, 70, k), lerp(20, 110, k)], legB: [lerp(-14, 10, k), lerp(20, 120, k)] };
  }
  const j = joints(pose);
  const hands = { y: (j.aF.h[1] + j.aB.h[1]) / 2 - 6, x: (j.aF.h[0] + j.aB.h[0]) / 2 };
  let bar = { x: hands.x, y: hands.y, rot: (j.aF.h[1] - j.aB.h[1]) * 0.15 };
  if (after >= 0) {
    // the bar drops: gravity to the floor in 11 frames, a small bounce, then it rests (slightly tilted)
    const y0 = hands.y, floor = GROUND - 30, t = Math.min(after, 11) / 11;
    const fall = y0 + (floor - y0) * t * t, bounce = after > 11 && after < 17 ? -Math.sin(((after - 11) / 6) * Math.PI) * 18 : 0;
    bar = { x: x0 + (after > 11 ? 10 : (after / 11) * 10), y: after >= 11 ? floor + bounce : fall, rot: lerp(0, i % 2 ? 7 : -7, clamp(after / 11)) };
  }
  return { pose, bar, after, pre, win };
};

const Bar: React.FC<{ x: number; y: number; rot: number; plate: number }> = ({ x, y, rot, plate }) => (
  <g transform={`rotate(${rot} ${x} ${y})`}>
    <rect x={x - BAR_HALF - 20} y={y - 5} width={(BAR_HALF + 20) * 2} height={10} rx={4} fill="#c9ccd2" stroke="#3b3f45" strokeWidth={2} />
    {[-1, 1].map((s) => (
      <g key={s}>
        <rect x={x + s * (BAR_HALF - 4) - 9} y={y - plate} width={18} height={plate * 2} rx={4} fill="#25272c" stroke="#8b9099" strokeWidth={2.5} />
        <rect x={x + s * (BAR_HALF + 10) - 6} y={y - plate * 0.72} width={12} height={plate * 1.44} rx={3} fill="#33363c" stroke="#6d727b" strokeWidth={2} />
      </g>
    ))}
  </g>
);

const Scene: React.FC<{ race: RaceSpec }> = ({ race: r }) => {
  const f = useCurrentFrame();
  const plate = 20 + 26 * strainAt(r, f);
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <linearGradient id="bbWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a1d25" /><stop offset="1" stopColor="#171a21" /></linearGradient>
        <linearGradient id="bbFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a2d34" /><stop offset="1" stopColor="#1b1d22" /></linearGradient>
      </defs>
      <rect x={0} y={0} width={1080} height={GROUND} fill="url(#bbWall)" />
      <ellipse cx={540} cy={300} rx={620} ry={260} fill="rgba(190,205,255,0.07)" />
      {/* the live weight, huge and faint on the back wall — fills the frame and keeps the stakes in view */}
      <text x={540} y={880} textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight={800} fontSize={360} fill="#fff" opacity={0.055} letterSpacing={-6}>{shownKg(r, f)}</text>
      <text x={540} y={990} textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight={800} fontSize={90} fill="#fff" opacity={0.07} letterSpacing={30}>KG</text>
      {/* rack + wall stripes */}
      {[560, 700, 840].map((y) => <line key={y} x1={110} y1={y} x2={970} y2={y} stroke="#20232a" strokeWidth={6} />)}
      {Array.from({ length: 7 }).map((_, k) => <circle key={k} cx={180 + k * 120} cy={500} r={34} fill="none" stroke="#2a2d34" strokeWidth={10} />)}
      {/* a coloured spotlight cone per lifter */}
      {r.racers.map((x, i) => {
        const out = isOut(r, i, f), c = x.mystery ? "220, 225, 255" : x.color;
        return <polygon key={i} points={`${XS[i] - 26},430 ${XS[i] + 26},430 ${XS[i] + 120},${GROUND} ${XS[i] - 120},${GROUND}`} fill={rgba(c, out ? 0.035 : 0.11)} />;
      })}
      {XS.map((x) => <rect key={x} x={x - 30} y={420} width={60} height={14} rx={4} fill="#3a3d44" />)}
      <rect x={0} y={GROUND} width={1080} height={180} fill="url(#bbFloor)" />
      <line x1={110} y1={GROUND} x2={970} y2={GROUND} stroke="#5a5e66" strokeWidth={3} />
      <GoldenSpot x={XS[winnerIndex(r)]} y={GROUND} at={fr(r.finish)} top={434} />
      {r.racers.map((x, i) => {
        const L = lifter(r, i, f), out = L.after >= 0;
        return (
          <g key={i}>
            {out && <Bar x={L.bar.x} y={L.bar.y} rot={L.bar.rot} plate={plate} />}
            <Racer pose={L.pose} color={x.mystery ? "205, 212, 255" : x.color} mystery={x.mystery} groundY={GROUND} glow={out ? 0 : 0.8 + 0.6 * L.win} dim={out ? lerp(1, 0.42, clamp(L.after / 30)) : 1} strain={strainOf(r, i, f)} />
            {!out && <Bar x={L.bar.x} y={L.bar.y} rot={L.bar.rot} plate={plate} />}
            {L.pre > 0.3 && !out && [0, 1].map((k) => {
              const t = ((f + k * 9 + i * 5) % 18) / 18;
              return <circle key={k} cx={XS[i] + (k ? 30 : -30) + t * (k ? 26 : -26)} cy={1150 + t * 60} r={4} fill="#8fd0ff" opacity={1 - t} />;
            })}
            {out && <Impact x={XS[i]} y={lifter(r, i, fr(x.out!) - 1).bar.y} at={fr(x.out!)} color={x.color} size={0.8} />}
            {out && <Smoke x={XS[i]} y={GROUND - 10} at={fr(x.out!) + 11} seed={i + 3} />}
            <Tag x={XS[i]} y={GROUND + 50} text={x.name} color={x.mystery ? "205, 212, 255" : x.color} dim={out ? 0.45 : 1} maxW={172} />
          </g>
        );
      })}
      {/* the beaten lifters react to ??? — drawn on top, above the dropped bars, pointing away from the winner */}
      {r.racers.map((x, i) => (x.bubbles ?? []).map((bb, k) => {
        const h = joints(lifter(r, i, f).pose).head, wi = winnerIndex(r);
        return <Bubble key={`${i}-${k}`} x={h[0]} y={Math.min(h[1] - 24, GROUND - 250)} text={bb.text} at={fr(bb.at)} side={i < wi ? -1 : 1} />;
      }))}
      {/* winner lock-out glow */}
      {(() => {
        const w = winnerIndex(r), L = lifter(r, w, f);
        if (L.win <= 0) return null;
        return <circle cx={XS[w]} cy={1110} r={lerp(60, 150, easeOut(L.win))} fill="none" stroke={rgba("220, 225, 255", 0.6)} strokeWidth={4} opacity={1 - L.win * 0.6} />;
      })()}
    </svg>
  );
};

export const barbell: LayoutKit = {
  Scene,
  pos: (r, i, f) => { const L = lifter(r, i, f); return { x: XS[i], y: L.after >= 0 ? GROUND - 160 : 1170 }; },
  wide: () => ({ x: 540, y: 905 }),
  live: (r, f) => `${shownKg(r, f)} ${r.counter?.unit ?? "KG"}`,
  impacts: (r) => r.racers.filter((x) => x.out !== undefined).flatMap((x) => [fr(x.out!), fr(x.out!) + 11]), // the snap, then the bar hits the floor
  sfx: (r) => {
    const out: Sfx[] = [];
    let last = shownKg(r, 0);
    for (let f = 1; f < fr(r.finish) + 2; f++) { const k = shownKg(r, f); if (k !== last) { out.push({ name: "rep", at: f, volume: 0.5 }); last = k; } }
    r.racers.forEach((x) => {
      if (x.out === undefined) return;
      const t = fr(x.out);
      out.push({ name: "air-whoosh", at: t - 34, volume: 0.35 }, { name: "day100-drop", at: t, volume: 0.8 }, { name: "clank", at: t + 11, volume: 0.85 }, { name: "crash", at: t + 11, volume: 0.75 });
    });
    out.push({ name: "deep-hit", at: fr(r.finish), volume: 0.8 });
    return out;
  },
};
export const barbellPos = (r: RaceSpec, i: number, f: number): Focus => barbell.pos(r, i, f);
