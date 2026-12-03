import React from "react";
import { joints, type Pose } from "../viral/rig";
import { Bubble, Count, Embers, GoldenSpot, Impact, Racer, Smoke, Tag, bubbleBox, bubbleOn, countBox, hiddenCounts, measure, popAgeOf, useTick } from "./fx";
import { ACCENTS, STAGE_MID, clamp, focusAt, fr, lerp, rgba, smooth, strainOf, winnerIndex, type RaceRacer, type RaceSpec, type Weather } from "./spec";
import { GROUND, lanes, mute, tagPlan } from "./zones";
import type { LayoutKit, Sfx } from "./kit";

// pullup-bar-endurance: 3 colour-coded racers hang on one bar doing reps; time-jump cards (30 / 100 / 365 DAYS LATER)
// shift the weather and the counters; the quitter lets go early, the obsessive burns out, the steady one is still there.
// Zone B framing: the bar at y 600 spans the column (posts at x 150 / 890), the rep counters sit just above it, the racers
// hang from it (feet ~y 1080) and drop to the floor at y 1176 when they let go.
const BAR_Y = 600, SCALE = 1.22, XS = lanes(3, 250), POSTS = [150, 890], COUNT_Y = BAR_Y - 44, COUNT_SIZE = 48;
const RIG_Y = 440; // the lighting truss just inside Zone B (its lamps hang to y 498, above the counters)
const PER_DAY: Record<string, number> = { steady: 20, burnout: 45, quitter: 8 };
// already mid-set at frame 0 (mid-action hook): reps done so far, mid-pull
const START_CYCLES: Record<string, number> = { steady: 3.3, burnout: 5.6, quitter: 2.2 };

// reps per tick for each personality (steady 0.75/s; burnout accelerates; quitter fades)
const rate = (x: RaceRacer, f: number) => {
  const out = x.out !== undefined ? fr(x.out) : Infinity;
  if (f >= out) return 0;
  if (x.role === "burnout") return 1 / lerp(24, 15, clamp(f / out));
  if (x.role === "quitter") return 1 / lerp(26, 72, clamp(f / out));
  return 1 / 40;
};
const tables = new Map<string, number[][]>();
// rep cycles done by racer i at tick f — tabulated per tick and interpolated, so 60 fps moves the body smoothly
const cycles = (r: RaceSpec, i: number, f: number) => {
  const key = JSON.stringify(r.racers.map((x) => [x.role, x.out])) + r.seconds;
  let t = tables.get(key);
  if (!t) {
    const n = fr(r.seconds) + 3;
    t = r.racers.map((x) => { const c = [START_CYCLES[x.role ?? "steady"] ?? 3]; for (let k = 1; k < n; k++) c.push(c[k - 1] + rate(x, k - 1)); return c; });
    tables.set(key, t);
  }
  const c = t[i], k = Math.max(0, Math.min(c.length - 2, Math.floor(f)));
  return lerp(c[k], c[k + 1], clamp(f - k));
};
const liftOf = (c: number) => { const u = c % 1; return u < 0.45 ? smooth(u / 0.45) : u < 0.55 ? 1 : 1 - smooth((u - 0.55) / 0.45); };
const dayAt = (r: RaceSpec, f: number) => { let d = 1; for (const e of r.events ?? []) if (f >= fr(e.at)) d = e.day ?? d; return d; };
export const repsAt = (r: RaceSpec, i: number, f: number) => {
  const x = r.racers[i], done = Math.floor(cycles(r, i, f) + 0.55);
  let bonus = 0;
  for (const e of r.events ?? []) {
    const t = fr(e.at);
    if (x.out !== undefined && t >= fr(x.out)) continue;
    if (f >= t) bonus += Math.round((Math.max(1, e.day ?? 1) - 1) * (PER_DAY[x.role ?? "steady"] ?? 20) * smooth((f - t) / 24) / 10) * 10;
  }
  return done + bonus;
};

const hang = (xc: number, lift: number, legs: number): Pose => {
  // wide grip: the hands stay ~150 px apart on the bar through the whole rep (arms clear of the face)
  const up = lerp(150, 98, lift), bend = lerp(0, 82, lift);
  const base: Pose = { x: 0, y: 0, scale: SCALE, torso: 0, head: -4 * lift, armF: [up, bend], armB: [-up, -bend], legF: [6 + legs * 34, legs * 70], legB: [-6 + legs * 22, legs * 80] };
  const j = joints(base);
  return { ...base, x: xc - (j.aF.h[0] + j.aB.h[0]) / 2, y: BAR_Y - (j.aF.h[1] + j.aB.h[1]) / 2 };
};
// slumped on the floor: the lowest of the feet / the seat rests on the ground line
const plant = (p: Pose): Pose => { const j = joints(p); return { ...p, y: p.y + GROUND - 4 - Math.max(j.lF.ft[1], j.lB.ft[1], j.hip[1] + 10 * SCALE) }; };
// where racer i is and how they look at tick f
const body = (r: RaceSpec, i: number, f: number) => {
  const x = r.racers[i], out = x.out !== undefined ? fr(x.out) : Infinity, after = f - out;
  const c = cycles(r, i, f), lift = liftOf(c);
  const swing = Math.sin(f / 13 + i) * 3;
  if (after < 0) {
    const p = hang(XS[i] + swing, lift, lift * 0.6);
    return { pose: p, fallen: 0, head: joints(p).head, burn: x.role === "burnout" ? clamp((f - (out - 150)) / 120) : 0 };
  }
  // let go: drop to the ground in 12 ticks, then sit slumped
  const from = hang(XS[i], 0, 0), t = clamp(after / 12), k = smooth((after - 12) / 14), land = GROUND - 150 * SCALE;
  const sit = plant({ x: XS[i], y: GROUND - 60 * SCALE, scale: SCALE, torso: 26, head: 30, armF: [56, 40], armB: [40, 50], legF: [84, 8], legB: [78, 14] });
  const pose: Pose = after < 12
    ? { ...from, y: from.y + (land - from.y) * t * t, armF: [lerp(150, 165, t), 10], armB: [lerp(-150, -165, t), -10], legF: [10, 30 * t], legB: [-10, 30 * t] }
    : { x: XS[i], y: lerp(land, sit.y, k), scale: SCALE, torso: lerp(4, sit.torso!, k), head: lerp(0, sit.head!, k), armF: [lerp(150, 56, k), 40 * k], armB: [lerp(-150, 40, k), 50 * k], legF: [lerp(10, 84, k), lerp(30, 8, k)], legB: [lerp(-10, 78, k), lerp(30, 14, k)] };
  return { pose, fallen: k, head: joints(pose).head, burn: 0 };
};

const weatherAt = (r: RaceSpec, f: number): { kind: Weather; k: number } => {
  let kind: Weather = r.weather ?? "clear", at = -999;
  for (const e of r.events ?? []) if (f >= fr(e.at) && e.weather) { kind = e.weather; at = fr(e.at); }
  return { kind, k: clamp((f - at) / 12) };
};
const SKY: Record<Weather, [string, string]> = { clear: ["#232733", "#1c1f28"], rain: ["#202a37", "#1c2531"], snow: ["#263042", "#2c3a4b"], storm: ["#1b1f28", "#1a1f28"], dawn: ["#43291a", "#1e2027"] };

const Scene: React.FC<{ race: RaceSpec }> = ({ race: r }) => {
  const f = useTick();
  const w = weatherAt(r, f), [top, bottom] = SKY[w.kind], fo = focusAt(r, f), win = winnerIndex(r);
  const spots = tagPlan(r.racers.map((x) => x.name), XS, measure);
  const bodies = r.racers.map((_, i) => body(r, i, f));
  const outAt = (i: number) => r.racers[i].out !== undefined && f >= fr(r.racers[i].out!);
  const accentOf = (i: number) => (fo.i === i ? fo.accent : null);
  // a live counter never touches a speech bubble or another counter (the bubble wins, then the focal racer's counter)
  const values = r.racers.map((_, i) => repsAt(r, i, f).toLocaleString("en-US"));
  const bubbles = r.racers.flatMap((x, i) => (x.bubbles ?? []).filter((bb) => bubbleOn(f, fr(bb.at))).map((bb) => bubbleBox(bodies[i].head[0], bodies[i].head[1] - 26, bb.text, i === 2 ? -1 : 1)));
  const hidden = hiddenCounts(r.racers.map((_, i) => ({ i, box: countBox(XS[i], COUNT_Y, values[i], COUNT_SIZE * (outAt(i) ? 0.82 : 1)), prio: fo.i === i ? 2 : outAt(i) ? 0 : 1 })), bubbles);
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <linearGradient id="puSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor={bottom} /></linearGradient>
        <linearGradient id="puGround" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={w.kind === "snow" ? "#c9d3de" : "#31343c"} /><stop offset="0.3" stopColor={w.kind === "snow" ? "#8a95a3" : "#22242a"} /><stop offset="1" stopColor="#17181c" /></linearGradient>
      </defs>
      <rect x={0} y={0} width={1080} height={GROUND} fill="url(#puSky)" />
      <ellipse cx={520} cy={640} rx={600} ry={320} fill="rgba(190,205,255,0.07)" />
      {/* back wall: panel seams + the live day, huge and faint behind the racers */}
      {[260, 395, 645, 780].map((x) => <line key={x} x1={x} y1={RIG_Y + 16} x2={x} y2={GROUND} stroke="rgba(255,255,255,0.06)" strokeWidth={3} />)}
      {/* the lighting rig at the top of Zone B: a truss with one lamp over each racer (the source of its cone of light) */}
      <g stroke="rgba(226,232,245,0.2)" strokeWidth={3} fill="none">
        <line x1={POSTS[0]} y1={RIG_Y} x2={POSTS[1]} y2={RIG_Y} />
        <line x1={POSTS[0]} y1={RIG_Y + 16} x2={POSTS[1]} y2={RIG_Y + 16} />
        <polyline strokeWidth={2} points={Array.from({ length: 19 }, (_, k) => `${POSTS[0] + k * ((POSTS[1] - POSTS[0]) / 18)},${k % 2 ? RIG_Y + 16 : RIG_Y}`).join(" ")} />
      </g>
      {XS.map((x, i) => {
        const c = fo.i === i ? ACCENTS[fo.accent] : mute(r.racers[i].color);
        return (
          <g key={i}>
            <line x1={x} y1={RIG_Y + 16} x2={x} y2={RIG_Y + 28} stroke="rgba(226,232,245,0.3)" strokeWidth={3} />
            <path d={`M ${x - 18} ${RIG_Y + 28} L ${x + 18} ${RIG_Y + 28} L ${x + 26} ${RIG_Y + 58} L ${x - 26} ${RIG_Y + 58} Z`} fill="#2b2f3a" stroke="rgba(226,232,245,0.24)" strokeWidth={2} />
            <ellipse cx={x} cy={RIG_Y + 58} rx={24} ry={6} fill={rgba(c, outAt(i) ? 0.25 : 0.75)} />
          </g>
        );
      })}
      <text x={520} y={1120} textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight={800} fontSize={250} fill="#fff" opacity={0.065}>{`DAY ${dayAt(r, f)}`}</text>
      {/* Day 1: one cold overhead spotlight in the dark (rain on Day 100, snow + embers on Day 365, gold on the winner) */}
      {w.kind === "clear" && <polygon points={`${XS[1] - 70},420 ${XS[1] + 70},420 905,${GROUND} 135,${GROUND}`} fill="rgba(215,225,255,0.07)" />}
      {/* a cone of light per racer from the bar: the focal racer's in the beat's accent */}
      {r.racers.map((x, i) => {
        const c = fo.i === i ? ACCENTS[fo.accent] : mute(x.color);
        return <polygon key={i} points={`${XS[i] - 30},${BAR_Y + 12} ${XS[i] + 30},${BAR_Y + 12} ${XS[i] + 130},${GROUND} ${XS[i] - 130},${GROUND}`} fill={rgba(c, fo.i === i ? 0.16 : outAt(i) ? 0.04 : 0.1)} />;
      })}
      {/* posts + bar */}
      {POSTS.map((x) => <rect key={x} x={x - 10} y={BAR_Y - 22} width={20} height={GROUND - BAR_Y + 22} rx={5} fill="#646973" stroke="#2c2f35" strokeWidth={2} />)}
      <rect x={POSTS[0] - 4} y={BAR_Y - 8} width={POSTS[1] - POSTS[0] + 8} height={16} rx={8} fill="#d6dae0" stroke="#4a4e56" strokeWidth={2} />
      <rect x={0} y={GROUND} width={1080} height={1920 - GROUND} fill="url(#puGround)" />
      <line x1={100} y1={GROUND} x2={980} y2={GROUND} stroke="#5d616a" strokeWidth={3} />
      <GoldenSpot x={XS[win]} y={GROUND} at={fr(r.finish)} />
      {r.racers.map((x, i) => {
        const b = bodies[i], out = outAt(i);
        const j = joints(b.pose);
        return (
          <g key={i}>
            <Embers x={j.sh[0]} y={j.sh[1] + 40} k={b.burn} seed={i + 2} />
            <Racer pose={b.pose} color={x.color} focus={accentOf(i)} groundY={out ? GROUND : undefined} glow={out ? (fo.i === i ? 0.6 : 0) : 0.9} dim={out ? lerp(1, 0.55, b.fallen) : 1} strain={strainOf(r, i, f)} />
            {out && <Impact x={XS[i]} y={BAR_Y + 10} at={fr(x.out!)} size={0.95} />}
            {out && <Smoke x={XS[i]} y={GROUND - 8} at={fr(x.out!) + 12} seed={i + 5} scale={1.15} />}
            {x.role === "burnout" && out && <Smoke x={XS[i]} y={BAR_Y + 180} at={fr(x.out!)} seed={i + 9} scale={0.95} />}
            <Count x={XS[i]} y={COUNT_Y} value={values[i]} size={COUNT_SIZE} focus={accentOf(i)} out={out} hidden={hidden.has(i)}
              popAge={out ? undefined : popAgeOf((t) => Math.floor(repsAt(r, i, t) / 10), f)} />
            <Tag spot={spots[i]} text={x.name} color={x.color} focus={accentOf(i)} out={out && fo.i !== i} />
            {(x.bubbles ?? []).map((bb, k) => <Bubble key={k} x={b.head[0]} y={b.head[1] - 26} text={bb.text} at={fr(bb.at)} side={i === 2 ? -1 : 1} />)}
          </g>
        );
      })}
    </svg>
  );
};

export const pullup: LayoutKit = {
  Scene,
  pos: (r, i, f) => { const j = joints(body(r, i, f).pose); return { x: XS[i], y: (j.hip[1] + j.sh[1]) / 2 }; },
  wide: () => ({ x: 540, y: STAGE_MID }),
  live: (r, f) => `DAY ${dayAt(r, f)}`,
  milestone: (r, f) => dayAt(r, f), // the DAY line pops on every time jump
  weather: weatherAt,
  impacts: (r) => [...r.racers.filter((x) => x.out !== undefined).flatMap((x) => [fr(x.out!), fr(x.out!) + 12]), ...(r.events ?? []).map((e) => fr(e.at))],
  sfx: (r) => {
    const out: Sfx[] = [];
    r.racers.forEach((x, i) => {
      for (let f = 1; f < fr(r.seconds); f++) if (Math.floor(cycles(r, i, f) + 0.55) > Math.floor(cycles(r, i, f - 1) + 0.55)) out.push({ name: "rep", at: f, volume: 0.2 });
      if (x.out !== undefined) out.push({ name: "day100-drop", at: fr(x.out), volume: 0.75 }, { name: "crash", at: fr(x.out) + 12, volume: 0.8 });
    });
    for (const e of r.events ?? []) out.push({ name: "air-whoosh", at: fr(e.at) - 6, volume: 0.5 }, { name: "day100-drop", at: fr(e.at), volume: 0.85 });
    out.push({ name: "deep-hit", at: fr(r.finish), volume: 0.8 });
    return out;
  },
};
