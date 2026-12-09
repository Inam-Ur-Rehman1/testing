import React from "react";
import { joints, type Pose } from "../viral/rig";
import { pillGone, Bubble, BUBBLE_SPOTS, type BubbleSpot, bubbleFree, pillBox, colFit, pillDropY, pillShift, zoneFade, type CamState, Embers, GoldenSpot, HeadPill, Impact, Racer, Shatter, Smoke, Streaks, WinBurst, aboveHud, measure, pillLifts, popAgeOf, useCam, useTick } from "./fx";
import { ACCENTS, STAGE_MID, SPEED_CYCLE, cameraAt, cutFrames, jointXs, jointYs, TICK, chaosKind, chaosOf, clamp, comeback, dizzyOf, easeOut, fitFollow, focusAt, fr, glide, leaderAt, lerp, propFor, propOf, rageOf, rgba, smooth, strainOf, winnerIndex, type RaceRacer, type RaceSpec } from "./spec";
import { lanes, mute, PILL, PILL_H, ZONE, pillWidth } from "./zones";
import type { LayoutKit, Sfx } from "./kit";

// rope-climb-race (v3, user 2026-12-07): 4 colour-coded climbers (max 4 lanes, inside x 100–880) race up vertical ropes to the
// checkered finish beam. Climbers are 1.2× (+33 % on v2's 0.9) on a taller world (1080 × 2500) the camera scrolls up with the
// pack, so the header (y 220–360) stays clear: every pill rides 75 px above the climber's highest hand, the highest one
// always below y 430. Story: the fake-out surger falls (~4.2 s), the obsessive burns out (~9 s), the rival leader slips
// (~13.4 s) and the ??? underdog — last at frame 0 while the others flash "TOO SLOW" — passes the rival late (~16.6 s) and
// tops out at ~18.3 s: a 0.4 s celebration, then the stamp + prompt overlay for 0.6 s.
const SCALE = 1.2, BEAM_Y = 600, SPAN = 800, WORLD = { w: 1080, h: 2500 };
const REACH = (112 + 62 + 58) * SCALE; // hip → top hand when the arm is straight up the rope
const TOP_HIP = BEAM_Y + 18 + Math.round(REACH), BOTTOM_HIP = TOP_HIP + SPAN, GROUND = BOTTOM_HIP + Math.round(156 * SCALE);
// the 4 ropes, 188 px apart and centred 12 px left of the column's middle (Codex QA 2026-12-08, strict safe column): a climber's
// drawn silhouette reaches 70 px left / 102 px right of its rope (the elbow-out hand), so the pack spans x ≈ 126–862 in the
// wide shot — inside x 100–880 with ≥ 13 px left for the stroke highlight even at the wide follow's ×1.016 (it was 127–885)
const LANE_GAP = 188, LANE_SHIFT = -12;
const XS = lanes(4, LANE_GAP).map((x) => x + LANE_SHIFT);
// the speed tumble (Codex QA 2026-12-08, re-test of 8d86821): a tight ball (0.68× — falling away from the lens) turned round a
// pivot 14 px left of the rope, thighs tucked over the top (220° = -140°, so the unfold to the resting pose swings over the
// head, never out to the left) — the drawn silhouette keeps ≥ 20 px from the next climber on every 60 fps frame of 4.0–5.4 s
const TUCK_S = 0.68, TUCK_DX = -14, TUCK_ARM = 80, TUCK_LEG = 220;
const HI: [number, number] = [-178, 0], LO: [number, number] = [-120, -128]; // top hand straight up / lower hand, elbow out
const mixL = (a: [number, number], b: [number, number], t: number): [number, number] => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
// the same, turning each angle the short way round (−178° → 160° swings 22° over the top, never 338° out through the side)
const near = (a: number, b: number) => b + 360 * Math.round((a - b) / 360);
const mixA = (a: [number, number], b: [number, number], t: number): [number, number] => [lerp(a[0], near(a[0], b[0]), t), lerp(a[1], near(a[1], b[1]), t)];
const xOf = (r: RaceSpec, i: number) => XS[Math.min(i, 3)];

// height 0 → 1 (top) of climber i at time t (s), before any fall — the race is on at frame 0 (mid-action hook)
const rivalH = (r: RaceSpec, x: RaceRacer, t: number) => 0.18 + 0.86 * (t / r.finish) - 0.12 * (x.slip !== undefined && t >= x.slip ? smooth((t - x.slip) / 0.4) : 0);
const rivalOf = (r: RaceSpec) => r.racers.find((x) => x.role === "rival") ?? r.racers[0];
const climbT = (r: RaceSpec, x: RaceRacer, t: number): number => {
  const out = x.out ?? r.finish, over = r.overtake ?? r.finish - 1.7;
  switch (x.role) {
    case "surge": return 0.26 + 0.3 * easeOut(Math.min(t, out) / out);
    case "burnout": return 0.2 + 0.42 * Math.pow(clamp(Math.min(t, out) / out), 0.8);
    case "rival": return rivalH(r, x, Math.min(t, r.finish + 1));
    default: return Math.min(1, comeback(t, 0.03, over, rivalH(r, rivalOf(r), over), r.finish, 1, 1.25)); // the ??? underdog: a near-even, calm pace
  }
};
const climb = (r: RaceSpec, x: RaceRacer, f: number) => climbT(r, x, f / TICK);
// the hand-over-hand phase (half cycles): follows the height climbed — frantic (×1.8) on the hyper-speed surger — except the
// calm winner, who keeps ONE even tempo from frame 0 to the beam (2.45 half cycles a second)
const CALM_TEMPO = 2.45;
const gripPhase = (r: RaceSpec, x: RaceRacer, i: number, f: number) => {
  const k = chaosKind(r, x);
  return k === "calm" ? (f / TICK) * CALM_TEMPO + i * 0.37 : climb(r, x, f) * 46 * (k === "speed" ? SPEED_CYCLE : 1) + i * 0.37;
};
const state = (r: RaceSpec, i: number, f: number) => {
  const x = r.racers[i], X = xOf(r, i), t = f / TICK;
  // flung limbs (a slip, a fall) swing toward the middle of the wall: a left-lane climber's arms never reach out past the
  // frame's left edge, where the camera could only follow with a sudden zoom (camera continuity, Codex QA 2026-12-08)
  const cl = X < 540 ? -1 : 1;
  const out = x.out !== undefined ? fr(x.out) : Infinity, after = f - out;
  const h = climb(r, x, Math.min(f, out));
  const hip = lerp(BOTTOM_HIP, TOP_HIP, h);
  const won = x.winner && t >= r.finish;
  if (after < 0) {
    // hand over hand on the rope (one hand straight up, the other lower with the elbow out), legs wrapped round it
    const u = 0.5 + 0.5 * Math.sin(gripPhase(r, x, i, Math.min(f, out)) * Math.PI);
    let pose: Pose = { x: X + 4, y: hip, scale: SCALE, torso: 2, head: -8, armF: mixL(HI, LO, u), armB: mixL(LO, HI, u), legF: [lerp(60, 48, u), lerp(120, 96, u)], legB: [lerp(48, 60, u), lerp(96, 120, u)] };
    // the slip: the hands lose the rope for an instant (arms flung up, legs kicking) before they catch it again
    const sk = x.slip !== undefined && t >= x.slip && t < x.slip + 0.9 ? Math.sin(clamp((t - x.slip) / 0.9) * Math.PI) : 0;
    if (sk > 0) pose = { ...pose, torso: 2 - 10 * sk * cl, head: -8 - 16 * sk * cl, armF: mixA(pose.armF!, [-160 * cl, -30 * cl], sk), armB: mixA(pose.armB!, [-150 * cl, 30 * cl], sk), legF: mixA(pose.legF!, [20 * cl, 10 * cl], sk), legB: mixA(pose.legB!, [-30 * cl, 20 * cl], sk) };
    // the win: one hand on the beam, the other punches the air for the 0.4 s celebration
    if (won) { const v = smooth((t - r.finish) / 0.2); pose = { ...pose, armF: HI, armB: mixL(pose.armB!, [-140, -40], v), head: lerp(-8, -22, v) }; }
    return { pose, h, after, lying: 0, speed: Math.abs(climb(r, x, f) - climb(r, x, f - 3)) * 30, spin: 0 };
  }
  // the fall: drop to the floor (14 ticks), then lie there in the smoke
  const ft = clamp(after / 14), y = hip + (GROUND - 40 - hip) * ft * ft, k = smooth((after - 14) / 12);
  // the hyper-speed surger tucks into a tight ball (drawn a touch smaller, falling away from the lens) and turns head over
  // heels round the body's centre, so the spin stays inside its own lane (Codex QA 2026-12-08: never past x 100 on the left,
  // never across the next climber); the landing then unfolds FROM that tuck at the same x (no jump at the 14-tick switch)
  const tuck = chaosKind(r, x) === "speed";
  const TA = { armF: [TUCK_ARM, 150] as [number, number], armB: [TUCK_ARM - 20, 150] as [number, number], legF: [TUCK_LEG, 150] as [number, number], legB: [TUCK_LEG + 10, 140] as [number, number] };
  // the tuck unfolds straight into the resting pose (never through the flung landing arm, which swept past x 100 at ~5.05 s)
  const REST = { armF: [40, 20] as [number, number], armB: [70, 20] as [number, number], legF: [96, 10] as [number, number], legB: [86, 6] as [number, number] };
  // a fall faces the middle of the wall (facing −1 mirrors the whole pose for the two right lanes), so flung arms and the body
  // lying on the floor never reach out past a world edge, where the camera could only follow with a sudden zoom (camera
  // continuity, Codex QA 2026-12-08); both arms fling up toward the middle
  const c = X < 540 ? 1 : -1;
  const land = { armF: [lerp(150, 40, k), 20] as [number, number], armB: [lerp(140, 70, k), 20] as [number, number], legF: [lerp(20, 96, k), lerp(40, 10, k)] as [number, number], legB: [lerp(10, 86, k), lerp(30, 6, k)] as [number, number] };
  // the first 6 ticks of a fall blend from the last grip on the rope into the fling (no one-frame snap of the limbs); the
  // grip's angles are mirrored into the fall's facing. The tuck snaps into its small ball.
  const grip = after < 6 && !tuck ? state(r, i, out - 0.001).pose : null, g = smooth(after / 6);
  const m = (v: [number, number] | undefined): [number, number] => [(v?.[0] ?? 0) * c, (v?.[1] ?? 0) * c];
  const ease = (p: Pose): Pose => (grip ? { ...p, torso: lerp((grip.torso ?? 0) * c, p.torso ?? 0, g), head: lerp((grip.head ?? 0) * c, p.head ?? 0, g), armF: mixA(m(grip.armF), p.armF!, g),
    armB: mixA(m(grip.armB), p.armB!, g), legF: mixA(m(grip.legF), p.legF!, g), legB: mixA(m(grip.legB), p.legB!, g), x: lerp(grip.x, p.x, g) } : p);
  const pose: Pose = ease(after < 14
    ? tuck
      ? { x: X + TUCK_DX * c, y, scale: SCALE * TUCK_S, torso: 40, head: 30, facing: c, ...TA }
      : { x: X + (6 + ft * 18) * c, y, scale: SCALE, torso: 18 * ft, head: 20 * ft, facing: c, armF: [150, 20], armB: [140, 20], legF: [20, 40], legB: [10, 30] }
    : tuck
      ? { x: X + TUCK_DX * c, y: lerp(GROUND - 40, GROUND - 28 * SCALE, k), scale: lerp(SCALE * TUCK_S, SCALE, k), torso: lerp(40, 80, k), head: lerp(30, 10, k), facing: c, armF: mixL(TA.armF, REST.armF, k), armB: mixL(TA.armB, REST.armB, k), legF: mixL(TA.legF, REST.legF, k), legB: mixL(TA.legB, REST.legB, k) }
      : { x: X + 24 * c, y: lerp(GROUND - 40, GROUND - 28 * SCALE, k), scale: SCALE, torso: lerp(18, 80, k), head: lerp(20, 10, k), facing: c, ...land });
  const spin = tuck ? 360 * easeOut(clamp(after / 14)) : 0;
  return { pose, h, after, lying: k, speed: 0, spin };
};
// the highest point of climber i (crown, head or top hand) and the lowest (feet) — the pill rides 75 px above the highest
const extent = (r: RaceSpec, i: number, f: number) => {
  const x = r.racers[i], s = state(r, i, f), j = joints(s.pose), R = 22 * j.s;
  const top = Math.min(j.head[1] - R * (propOf(x.name) === "crown" ? 2 : 1.05), j.aF.h[1] - 10, j.aB.h[1] - 10);
  return { s, j, top, bottom: Math.max(j.lF.ft[1], j.lB.ft[1], j.head[1] + R) };
};
const pillIn = (r: RaceSpec, i: number, f: number) => {
  const x = r.racers[i], e = extent(r, i, f);
  // the cut camera (named preview only; Codex FIX on PR #41, 9.30–9.40 s): a fallen climber's fading pill never pushes a live
  // climber's counter up into the header — it gives way instead
  const prio = r.cam === "cut" && e.s.after >= 0 ? 0 : focusAt(r, f).i === i ? 3 : e.s.after >= 0 ? 0 : 2;
  return { x: e.j.head[0], headTop: e.top, feetY: e.bottom, w: pillWidth(x.name, `${pctAt(r, i, f)}%`, measure), prio };
};
// the camera follows the pack up the ropes: every climber still on a rope (pill included) inside Zone B when they fit, else
// the leader's pill clear of the header
const followY = (r: RaceSpec, f: number) =>
  fitFollow(r.racers.map((_, i) => i).filter((i) => !(r.racers[i].out !== undefined && f >= fr(r.racers[i].out!))).map((i) => {
    const e = extent(r, i, f);
    return { top: e.top - PILL.above - PILL_H, bottom: e.bottom };
  }));
// the live % (how far up the rope the hips are), the leader and the header's live line
const pctAt = (r: RaceSpec, i: number, f: number) => Math.round(clamp((BOTTOM_HIP - state(r, i, f).pose.y) / (BOTTOM_HIP - TOP_HIP)) * 100);
const liveAt = (r: RaceSpec, f: number) => {
  if (f >= fr(r.finish)) return `${r.racers[winnerIndex(r)].name} WINS`;
  return `${r.racers[leaderAt(r, "rope3", (i, t) => climb(r, r.racers[i], t), f, 0.005)].name} LEADS`;
};

const Scene: React.FC<{ race: RaceSpec }> = ({ race: r }) => {
  const f = useTick(), t = f / TICK, cam = useCam();
  const w = winnerIndex(r), fin = fr(r.finish), fo = focusAt(r, f);
  const ex = r.racers.map((_, i) => extent(r, i, f)), Wj = ex[w].j;
  const accentOf = (i: number) => (fo.i === i ? fo.accent : null);
  const won = f >= fin ? smooth((f - fin) / 6) : 0;
  // each climber's whole actor HUD (pill, leader, bubble) shows only while its drawn silhouette fits the column (see hudAt)
  const hud = hudAt(r, f, cam), { pills, lift } = hud, line = hudLineAt(r, f);
  // the fail callout's band (Zone C) is masked off a fallen climber while a callout is up: a body the camera swings down
  // through y 1300-1520 as it opens out never shows behind the caption (Codex QA 2026-12-08, re-test of 42d814b, 5.57 s)
  const capK = calloutK(r, f), capY = (Y: number) => cam.y + (Y - STAGE_MID - cam.sy) / cam.z;
  return (
    <svg viewBox={`0 0 ${WORLD.w} ${WORLD.h}`} width={WORLD.w} height={WORLD.h} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs>
        <linearGradient id="rcSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1c2030" /><stop offset="0.5" stopColor="#242836" /><stop offset="1" stopColor="#1d212a" /></linearGradient>
        <pattern id="rcCheck" x={0} y={BEAM_Y - 4} width={16} height={16} patternUnits="userSpaceOnUse"><rect width={8} height={8} fill="#f2f2f2" /><rect x={8} y={8} width={8} height={8} fill="#f2f2f2" /></pattern>
        {capK > 0 && <linearGradient id="rcCapG" gradientUnits="userSpaceOnUse" x1={0} y1={capY(ZONE.C.top - 40)} x2={0} y2={capY(ZONE.C.top)}><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity={1 - capK} /></linearGradient>}
        {capK > 0 && <mask id="rcCap" maskUnits="userSpaceOnUse" x={0} y={0} width={WORLD.w} height={WORLD.h}><rect x={0} y={0} width={WORLD.w} height={WORLD.h} fill="url(#rcCapG)" /></mask>}
        <linearGradient id="rcFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#32353d" /><stop offset="0.3" stopColor="#212328" /><stop offset="1" stopColor="#17181c" /></linearGradient>
      </defs>
      <rect x={0} y={0} width={WORLD.w} height={GROUND} fill="url(#rcSky)" />
      {/* the climbing wall behind the ropes: plywood panels with coloured holds (depth: it reads at every height) */}
      {Array.from({ length: 22 }).map((_, k) => <line key={`h${k}`} x1={0} y1={BEAM_Y + 40 + k * 120} x2={WORLD.w} y2={BEAM_Y + 40 + k * 120} stroke="#2c3142" strokeWidth={4} />)}
      {Array.from({ length: 10 }).map((_, k) => <line key={`v${k}`} x1={k * 120 + 10} y1={BEAM_Y + 40} x2={k * 120 + 10} y2={GROUND} stroke="#2c3142" strokeWidth={4} />)}
      {Array.from({ length: 60 }).map((_, k) => {
        const x = 40 + ((k * 197) % 1000), y = BEAM_Y + 90 + ((k * 151) % (GROUND - BEAM_Y - 150)), c = ["#5a4a7a", "#3f6a6a", "#7a5a3a", "#6a3a4a"][k % 4];
        return <path key={`g${k}`} d={`M ${x} ${y} q 14 -12 26 0 q 4 12 -12 16 q -18 -2 -14 -16 Z`} fill={c} opacity={0.7} />;
      })}
      <ellipse cx={490} cy={TOP_HIP} rx={600} ry={420} fill="rgba(190,205,255,0.06)" />
      {/* height marks (25 / 50 / 75 %) across the wall */}
      {[0.25, 0.5, 0.75].map((m) => { const y = lerp(BOTTOM_HIP, TOP_HIP, m) - 40; return <line key={m} x1={100} y1={y} x2={880} y2={y} stroke="#fff" strokeWidth={3} strokeDasharray="8 16" opacity={0.18} />; })}
      {/* a cone of light per rope from the beam: the focal climber's in the beat's accent */}
      {r.racers.map((x, i) => {
        const c = fo.i === i ? ACCENTS[fo.accent] : mute(x.color), X = xOf(r, i);
        return <polygon key={i} points={`${X - 26},${BEAM_Y + 14} ${X + 26},${BEAM_Y + 14} ${X + 96},${GROUND} ${X - 96},${GROUND}`} fill={rgba(c, fo.i === i ? 0.14 : ex[i].s.after >= 0 ? 0.03 : 0.08)} />;
      })}
      {/* the finish beam: wood with a checkered finish band */}
      <rect x={100} y={BEAM_Y - 18} width={780} height={34} rx={6} fill="#76634b" stroke="#2d241a" strokeWidth={3} />
      <rect x={104} y={BEAM_Y - 5} width={772} height={18} fill="#141414" />
      <rect x={104} y={BEAM_Y - 5} width={772} height={18} fill="url(#rcCheck)" opacity={0.9} />
      {won > 0 && <rect x={xOf(r, w) - 80} y={BEAM_Y - 18} width={160} height={34} rx={6} fill={rgba(ACCENTS.gold, 0.9 * won)} style={{ filter: `drop-shadow(0 0 18px ${rgba(ACCENTS.gold, 0.95)})` }} />}
      {r.racers.map((x, i) => {
        const X = xOf(r, i), ch = chaosOf(r, i, f), sway = Math.sin(f / 17 + i) * 4 + Math.sin(f / 1.7) * 14 * ch.fury;
        if (chaosKind(r, x) !== "rage" || x.out === undefined || f < fr(x.out))
          return <line key={i} x1={X} y1={BEAM_Y + 14} x2={X + sway} y2={GROUND} stroke="#c2a578" strokeWidth={9} strokeLinecap="round" />;
        // the rage climber yanks the rope until it SNAPS at the grip: the top end whips up and swings, the rest drops with them
        const a = f - fr(x.out), cut = joints(state(r, i, fr(x.out) - 1).pose).aF.h[1], up = lerp(cut, BEAM_Y + 150, easeOut(clamp(a / 10)));
        const whip = Math.sin(a / 2.2) * 60 * Math.exp(-a / 30), hand = ex[i].j.aF.h;
        return (
          <g key={i}>
            <path d={`M ${X} ${BEAM_Y + 14} Q ${X + whip * 0.5} ${(BEAM_Y + up) / 2} ${X + whip} ${up}`} fill="none" stroke="#c2a578" strokeWidth={9} strokeLinecap="round" />
            <path d={`M ${hand[0]} ${hand[1]} Q ${X + 40} ${(hand[1] + GROUND) / 2} ${X + 70} ${GROUND - 6}`} fill="none" stroke="#c2a578" strokeWidth={9} strokeLinecap="round" />
          </g>
        );
      })}
      <rect x={0} y={GROUND} width={WORLD.w} height={WORLD.h - GROUND} fill="url(#rcFloor)" />
      <line x1={0} y1={GROUND} x2={WORLD.w} y2={GROUND} stroke="#5b5f68" strokeWidth={3} />
      <GoldenSpot x={xOf(r, w)} y={TOP_HIP + 200} at={fin} top={BEAM_Y} />
      {r.racers.map((x, i) => {
        const e = ex[i], s = e.s, out = s.after >= 0, j = e.j;
        const burn = x.role === "burnout" && !out ? clamp((f - (fr(x.out ?? r.finish) - 150)) / 120) : 0;
        // the ??? is revealed only once its silhouette fits the column, together with its pill and leader (Codex QA 2026-12-08:
        // it entered clipped at the right edge at 5.52 s)
        const fade = aboveHud(cam, e.top) * line.vis[i];
        if (fade <= 0.01) return null;
        return (
          <g key={i} opacity={fade} mask={out && capK > 0 ? "url(#rcCap)" : undefined}>
            {x.winner && t > (r.overtake ?? 99) - 1.2 && !out && <Streaks x={j.hip[0]} y={j.hip[1] + 70} color={mute(x.color)} k={clamp(s.speed * 2)} dir={1} seed={i + 4} />}
            <Embers x={j.sh[0]} y={j.sh[1] + 50} k={burn} seed={i + 1} />
            <Racer pose={s.pose} color={x.color} focus={accentOf(i)} glow={out ? (fo.i === i ? 0.6 : 0) : x.winner && f >= fin ? 1.6 : 0.9} dim={out ? lerp(1, 0.55, s.lying) : 1} groundY={out ? GROUND : undefined}
              mystery={x.mystery} strain={strainOf(r, i, f)} prop={propFor(r, x)} rage={rageOf(r, i, f)} lost={out ? s.after : -1}
              chaos={{ ...chaosOf(r, i, f), trail: [0, -1], dizzy: dizzyOf(r, i, f, 14), spin: s.spin, pivot: s.spin ? pivotOf(s.pose) : undefined }} />
            {out && chaosKind(r, x) === "rage" && (() => { const h = joints(state(r, i, fr(x.out!) - 1).pose).aF.h; return <Shatter x={h[0]} y={h[1]} at={fr(x.out!)} kind="wood" scale={1.3} />; })()}
            {out && (() => { const h = joints(state(r, i, fr(x.out!) - 1).pose).aF.h; return <Impact x={h[0]} y={h[1]} at={fr(x.out!)} size={0.9} />; })()}
            {out && <Impact x={xOf(r, i)} y={GROUND - 20} at={fr(x.out!) + 14} size={chaosKind(r, x) === "speed" ? 1.5 : 1} />}
            {out && <Smoke x={xOf(r, i) + (xOf(r, i) < 540 ? 24 : -24)} y={GROUND - 10} at={fr(x.out!) + 14} seed={i + 7} scale={1.3} />}
            {x.slip !== undefined && <Impact x={j.aF.h[0]} y={j.aF.h[1]} at={fr(x.slip)} size={0.8} />}
            {(x.bubbles ?? []).map((bb, k) => {
              // one spot and one continuous hold for the whole bubble, planned over every 60 fps frame of it (see bubblePlan):
              // never hidden or moved on a single frame
              const sp = bubblePlan(r, i, k);
              return sp ? <Bubble key={k} x={j.head[0]} y={hud.top[i] - 4 + sp.dy} text={bb.text} at={fr(bb.at)} hold={sp.hold} side={sp.side} beside={sp.beside ? besideOf(hud, i, sp.side) : undefined} /> : null;
            })}
          </g>
        );
      })}
      {/* the celebration burst, centred on the winner */}
      <WinBurst x={(Wj.sh[0] + Wj.hip[0]) / 2} y={(Wj.sh[1] + Wj.hip[1]) / 2} at={fin} />
      {/* the name pills ride 75 px above the highest point, on top of everything in the scene */}
      {r.racers.map((x, i) => (
        <HeadPill key={`p${i}`} x={pills[i].x} headTop={pills[i].headTop} feetY={pills[i].feetY} lift={lift[i]} name={x.name} value={`${pctAt(r, i, f)}%`}
          color={x.color} focus={accentOf(i)} out={ex[i].s.after >= 0} gone={pillGone(x.out, r.finish, t)} vis={line.pill[i]} tip={pills[i].tip} popAge={ex[i].s.after >= 0 ? undefined : popAgeOf((tt) => Math.floor(pctAt(r, i, tt) / 25), f)} />
      ))}
    </svg>
  );
};

// the tumble pivot: midway between the hip and the shoulders
const pivotOf = (p: Pose): [number, number] => { const j = joints(p); return [(j.hip[0] + j.sh[0]) / 2, (j.hip[1] + j.sh[1]) / 2]; };
// the drawn silhouette's scene x extent (limb strokes, the head, rotated by the tumble: see ropeShape)
const silX = (r: RaceSpec, i: number, f: number): [number, number] => {
  const sh = ropeShape(r, i, f);
  let l = sh.head.c[0] - sh.head.r, rr = sh.head.c[0] + sh.head.r;
  for (const [a, b, w] of sh.segs) { l = Math.min(l, a[0] - w, b[0] - w); rr = Math.max(rr, a[0] + w, b[0] + w); }
  return [l, rr];
};
// the actor HUD at tick f: each climber's pill (slid down inside Zone B, then stacked and column-clamped), how fully its silhouette
// fits the column (`fit`: its pill, leader and bubble show only while it does), the pill's drawn top and the boxes of every
// pill that is drawn (grown for its pop) — what a bubble must keep 14 px from. Pure, so tests read exactly what renders.
// every pill at tick tt, its head anchor dropped so it stays inside Zone B (pillDropY, before stacking); `tip` = the real top
const pillsAt = (r: RaceSpec, tt: number, cam: CamState) => r.racers.map((_, i) => {
  const p = pillIn(r, i, tt);
  return { ...p, tip: p.headTop, headTop: p.headTop + pillDropY(cam, p.headTop) };
});
export const hudAt = (r: RaceSpec, f: number, cam: CamState) => {
  const pills = pillsAt(r, f, cam), lift = pillLifts((tt) => pillsAt(r, tt, cam), f, cam);
  const fit = r.racers.map((_, i) => { const [l, rr] = silX(r, i, f); return colFit(cam, l, rr); });
  const k = r.racers.map((x, i) => fit[i] * (1 - pillGone(x.out, r.finish, f / TICK)));
  const top = r.racers.map((_, i) => pills[i].headTop - PILL.above - PILL_H - lift[i]);
  const boxes = r.racers.map((_, i) => (k[i] > 0.01 ? pillBox(cam, pills[i].x, pills[i].headTop, lift[i], pills[i].w) : null));
  return { pills, lift, fit, k, top, boxes, shown: boxes.filter((b): b is NonNullable<typeof b> => !!b) };
};
// the ONE spot and the ONE continuous hold of bubble k of climber i (Codex QA 2026-12-08, re-test of 42d814b: TOO SLOW vanished
// on single frames): every 60 fps frame of its life (pop, 48-tick hold, 8-tick fade) is checked with the real (shake-free)
// camera; the first of BUBBLE_SPOTS clear of every drawn pill (>= 14 px) on all of them, with the speaker inside the column,
// wins. If none is, the spot clear for the longest unbroken run from the start, with the hold cut so the fade ends inside it
// (>= 22 ticks of hold, else the bubble is left out). The bubble is then drawn on every frame of that hold, no per-frame check.
export const BUBBLE_HOLD = 48, BUBBLE_MIN_HOLD = 22;
// the HUD planned over the whole race (Codex QA 2026-12-08, re-test of b31abe3), on every 60 fps frame (half tick) with the real
// (shake-free) camera, memoized per race:
// - `vis`: every climber's body, pill and leader: shown only while its WHOLE drawn silhouette is inside x 100–880 (no
//   tolerance), all three fading together over 6 ticks into and out of every such stretch (the ??? leaked 7–18 px past x 880
//   at 5.75–5.77 s and on its way out at 0.87 / 3.35 s; Codex QA of PR #37: INTENSITY was cut by the left screen edge at
//   4.0 s in the push to QUICK FIX). The racer a push-in is on is kept inside by the camera, so its fall stays on screen.
// - `pill`: each pill's opacity (Zone B fade × out-fade × vis). A pill that fades never comes back until it has held steady
//   for 0.2 s and then fades back in over 0.2 s (every dip in the last 24 frames in which the racer was visible caps it), so a supporting counter gives one uninterrupted fade out instead of a
//   faint 3-frame return (QUICK FIX at 9.15–9.22 s).
export const HUD_HOLD = 24, REVEAL_FADE = 12;
const lines = new WeakMap<RaceSpec, { pill: number[][]; vis: number[][] }>();
// whether a drawn stickman (its limb segments of half-width w, and its head) comes within `pad` of a scene box
const touches = (sh: ReturnType<typeof ropeShape>, b: { l: number; r: number; t: number; b: number }, pad: number) => {
  const near = (x: number, y: number, e: number) => x >= b.l - e && x <= b.r + e && y >= b.t - e && y <= b.b + e;
  if (near(sh.head.c[0], sh.head.c[1], sh.head.r + pad)) return true;
  return sh.segs.some(([a, c, w]) => { for (let k = 0; k <= 8; k++) { const u = k / 8; if (near(a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u, w + pad)) return true; } return false; });
};
export const hudLine = (r: RaceSpec) => {
  const got = lines.get(r);
  if (got) return got;
  const N = Math.ceil(r.seconds * TICK * 2) + 2, raw: number[][] = [], fit: number[][] = [], safe: boolean[][] = [];
  for (let n = 0; n <= N; n++) {
    const f = n / 2, c = cameraAt(r, f, (q, ff) => bodyOf(r, q, ff), (ff) => rope.wide(r, ff), WORLD), cam: CamState = { ...c, sx: 0, sy: 0 };
    const h = hudAt(r, f, cam);
    raw.push(r.racers.map((x, i) => { const p = h.pills[i]; return zoneFade(cam, { x: p.x - p.w / 2 + pillShift(cam, p.x, p.w), y: h.top[i], w: p.w, h: PILL_H }) * (1 - pillGone(x.out, r.finish, f / TICK)); }));
    fit.push(h.fit);
    safe.push(r.racers.map((_, i) => { const [l, rr] = silX(r, i, f); return (l - cam.x) * cam.z + 540 >= 100 && (rr - cam.x) * cam.z + 540 <= 880; }));
  }
  const vis = fit.map((row) => [...row]);
  // the cut camera (named preview only; Codex QA of #42 at 4.450–4.500 s): a fallen climber's fading pill is gone before its
  // box would touch a live climber's drawn body (+ glow): it fades over the 6 ticks before the first such frame and stays out
  if (r.cam === "cut") r.racers.forEach((x, i) => {
    if (x.out === undefined) return;
    for (let n = Math.ceil(fr(x.out) * 2); n <= N; n++) {
      const f = n / 2, c = cameraAt(r, f, (q, ff) => bodyOf(r, q, ff), (ff) => rope.wide(r, ff), WORLD), cam: CamState = { ...c, sx: 0, sy: 0 };
      const h = hudAt(r, f, cam), p = h.pills[i], px = p.x + pillShift(cam, p.x, p.w);
      const box = { l: px - p.w / 2, r: px + p.w / 2, t: h.top[i], b: h.top[i] + PILL_H };
      const hit = r.racers.some((y, m) => m !== i && (y.out === undefined || f < fr(y.out)) && touches(ropeShape(r, m, f), box, 12));
      if (!hit) continue;
      for (let q = Math.max(0, n - REVEAL_FADE); q <= Math.min(N, fr(r.finish) * 2); q++) raw[q][i] *= q >= n ? 0 : (n - q) / REVEAL_FADE;
      break;
    }
  });
  // the cut camera (named preview only): a climber already inside the column on both sides of a cut is simply there in the
  // new shot — no fade-in after the cut and no fade-out before it
  const cuts = cutFrames(r, (q, ff) => bodyOf(r, q, ff), (ff) => rope.wide(r, ff), WORLD);
  r.racers.forEach((_, i) => {
    // every climber (the ??? since Codex QA 2026-12-08; every supporting climber since the re-test of PR #37: INTENSITY was
    // cut by the left screen edge at 4.0 s in the push to QUICK FIX) is drawn only on frames where ALL of its silhouette is inside x 100–880, fading over 6 ticks toward every frame
    // where it is not — in before a reveal, out ahead of an exit — so no part of it ever shows past the column
    let last = -Infinity;
    const dist = safe.map((row, n) => { if (cuts.has(n)) last = -Infinity; return row[i] ? n - last : ((last = n), 0); });
    let next = Infinity;
    for (let n = N; n >= 0; n--) {
      if (cuts.has(n + 1)) next = Infinity;
      if (!safe[n][i]) next = n;
      vis[n][i] = clamp(Math.min(dist[n], next - n) / REVEAL_FADE);
    }
  });
  // every dip in the window caps the pill: hold 0.2 s, then fade back in over 0.2 s. Only the frames in which the body could
  // be seen count, so a pill fades in and out WITH its body at the column edge.
  const back = (n: number, q: number) => clamp((n - q - HUD_HOLD / 2) / (HUD_HOLD / 2));
  const pill = raw.map((row, n) => row.map((_, i) => {
    let m = 1;
    for (let q = Math.max(0, n - HUD_HOLD); q <= n; q++) {
      if (vis[q][i] <= 0 && q !== n) continue;
      m = Math.min(m, Math.max(raw[q][i], back(n, q)));
    }
    return m * vis[n][i];
  }));
  const out = { pill, vis };
  lines.set(r, out);
  return out;
};
export const hudLineAt = (r: RaceSpec, f: number) => {
  const L = hudLine(r), n = Math.max(0, Math.min(L.pill.length - 1, Math.round(f * 2)));
  return { pill: L.pill[n], vis: L.vis[n] };
};
const plans = new WeakMap<RaceSpec, Map<string, (BubbleSpot & { hold: number }) | null>>();
// the scene x of climber i's drawn pill edge on a beside bubble's side (the pill as drawn, grown for its pop)
export const besideOf = (h: ReturnType<typeof hudAt>, i: number, side: 1 | -1) => {
  const b = h.boxes[i];
  return b ? (side > 0 ? b.x + b.w : b.x) : h.pills[i].x;
};
export const bubblePlan = (r: RaceSpec, i: number, k: number) => {
  let m = plans.get(r);
  if (!m) plans.set(r, (m = new Map()));
  const key = `${i}:${k}`;
  if (m.has(key)) return m.get(key)!;
  const bb = r.racers[i].bubbles![k], t0 = fr(bb.at), cands = BUBBLE_SPOTS(xOf(r, i) > 520 ? -1 : 1), run = cands.map(() => -1);
  const end = t0 + BUBBLE_HOLD + 8;
  for (let tt = t0; tt <= end + 1e-9; tt += 0.5) {
    const c = cameraAt(r, tt, (q, ff) => bodyOf(r, q, ff), (ff) => rope.wide(r, ff), WORLD), cam: CamState = { ...c, sx: 0, sy: 0 };
    const h = hudAt(r, tt, cam), hx = extent(r, i, tt).j.head[0];
    cands.forEach((s, q) => {
      if (run[q] < 0 && !(h.fit[i] >= 0.99 && bubbleFree(cam, hx, h.top[i] - 4 + s.dy, bb.text, s.side, h.shown, 14, s.beside ? besideOf(h, i, s.side) : undefined))) run[q] = tt - t0;
    });
    if (run[0] >= 0 && run.every((v) => v >= 0)) break;
  }
  const all = run.findIndex((v) => v < 0), best = run.indexOf(Math.max(...run));
  const hold = all >= 0 ? BUBBLE_HOLD : Math.floor(run[best] - 8 - 0.5);
  const got = all >= 0 ? { ...cands[all], hold } : hold >= BUBBLE_MIN_HOLD ? { ...cands[best], hold } : null;
  m.set(key, got);
  return got;
};
// the callout band mask, 0 -> 1: on over the 4 ticks before a fail / slip callout pops, full while it is up (its 34-tick hold +
// 6-tick fade), off over the 6 ticks after it has cleared — a body under the caption never crossfades with it
export const CALLOUT_HOLD = 34;
export const calloutK = (r: RaceSpec, f: number) => Math.max(0, ...r.racers.map((x) => {
  const at0 = x.out ?? x.slip;
  if (at0 === undefined || !x.callout) return 0;
  const d = f - (fr(at0) + 2), end = CALLOUT_HOLD + 6;
  return d < -4 || d > end + 6 ? 0 : d < 0 ? 1 + d / 4 : d > end ? 1 - (d - end) / 6 : 1;
}));
// climber i's camera focus and its real reach: the body is drawn rotated round its centre by `spin` during a tumble, so the
// joints are rotated the same way (l / r include the limb + rim width)
const bodyOf = (r: RaceSpec, i: number, f: number) => {
  const s = state(r, i, f), j = joints(s.pose), xs = jointXs(j), ys = jointYs(j), [px, py] = pivotOf(s.pose);
  const a = (s.spin * Math.PI) / 180, c = Math.cos(a), sn = Math.sin(a);
  const rx = xs.map((x, k) => px + (x - px) * c - (ys[k] - py) * sn), ry = xs.map((x, k) => py + (x - px) * sn + (ys[k] - py) * c);
  return { x: xOf(r, i), y: (j.hip[1] + j.sh[1]) / 2 - 40, l: Math.min(...rx) - 36, r: Math.max(...rx) + 36, b: Math.max(...ry) + 20, t: Math.min(...ry) - 30, pt: extent(r, i, f).top - PILL.above - PILL_H };
};
// the drawn silhouette of climber i at tick f in scene space (Codex QA 2026-12-08: silhouettes, not lane centres): the limb /
// torso segments and the head, rotated by the tumble exactly as `Racer` draws them, with the stroke half-width incl. the
// focus rim (limbs (15 + 9) / 2 · s, torso (19 + 9) / 2 · s, head 22 · s + 4.5 · s)
export const ropeShape = (r: RaceSpec, i: number, f: number) => {
  const s = state(r, i, f), j = joints(s.pose), [px, py] = pivotOf(s.pose);
  const a = (s.spin * Math.PI) / 180, c = Math.cos(a), sn = Math.sin(a);
  const R = (q: number[]): [number, number] => [px + (q[0] - px) * c - (q[1] - py) * sn, py + (q[0] - px) * sn + (q[1] - py) * c];
  const limb = 12 * j.s, torso = 14 * j.s;
  const segs: [[number, number], [number, number], number][] = [
    [R(j.sh), R(j.aB.e), limb], [R(j.aB.e), R(j.aB.h), limb], [R(j.hip), R(j.lB.k), limb], [R(j.lB.k), R(j.lB.ft), limb],
    [R(j.hip), R(j.sh), torso], [R(j.hip), R(j.lF.k), limb], [R(j.lF.k), R(j.lF.ft), limb], [R(j.sh), R(j.aF.e), limb], [R(j.aF.e), R(j.aF.h), limb],
  ];
  return { segs, head: { c: R(j.head), r: 26.5 * j.s } };
};

export const rope: LayoutKit = {
  Scene,
  pos: bodyOf,
  wide: (r, f) => glide((t) => ({ x: 540, y: followY(r, t) }), f),
  world: () => WORLD,
  live: liveAt, // "EGO LEADS" → "??? LEADS" → "??? WINS"
  milestone: liveAt,
  impacts: (r) => [...r.racers.filter((x) => x.out !== undefined).flatMap((x) => [fr(x.out!), fr(x.out!) + 14]), ...r.racers.filter((x) => x.slip !== undefined).map((x) => fr(x.slip!))],
  sfx: (r) => {
    const out: Sfx[] = [];
    r.racers.forEach((x, i) => {
      // a rope grab on every hand switch (until a fall)
      let prev = Math.floor(gripPhase(r, x, i, 0));
      const end = x.out !== undefined ? fr(x.out) : fr(r.finish);
      for (let f = 1; f < end; f++) { const k = Math.floor(gripPhase(r, x, i, f)); if (k !== prev) { out.push({ name: "rep", at: f, volume: 0.13 }); prev = k; } }
      if (x.out !== undefined && chaosKind(r, x) === "rage") out.push({ name: "clank", at: fr(x.out), volume: 0.8 });
      if (x.out !== undefined && chaosKind(r, x) === "speed") out.push({ name: "sub-drop", at: fr(x.out) + 14, volume: 0.6 });
      if (x.out !== undefined) out.push({ name: "air-whoosh", at: fr(x.out), volume: 0.55 }, { name: "day100-drop", at: fr(x.out), volume: 0.75 }, { name: "crash", at: fr(x.out) + 14, volume: 0.85 });
      if (x.slip !== undefined) out.push({ name: "air-whoosh", at: fr(x.slip) - 3, volume: 0.5 }, { name: "sub-drop", at: fr(x.slip), volume: 0.6 });
    });
    if (r.overtake !== undefined) out.push({ name: "air-whoosh", at: fr(r.overtake) - 6, volume: 0.6 }, { name: "clank", at: fr(r.overtake), volume: 0.35 });
    out.push({ name: "deep-hit", at: fr(r.finish), volume: 0.9 }, { name: "chime", at: fr(r.finish) + 4, volume: 0.6 });
    return out;
  },
};
