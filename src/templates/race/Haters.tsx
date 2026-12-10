import React from "react";
import { rand } from "../../components/Draw";
import { joints, type Pose } from "../viral/rig";
import { pillGone, Bubble, GoldenSpot, HeadPill, Impact, Racer, Smoke, WinBurst, aboveHud, measure, pillLifts, popAgeOf, useCam, useTick } from "./fx";
import { ACCENTS, TICK, clamp, fitFollow, followFade, focusAt, fr, glide, lerp, propOf, rageOf, rgba, smooth, strainOf, winnerIndex, type RaceSpec } from "./spec";
import { mute, PILL, PILL_H, pillWidth } from "./zones";
import { shoulderOf, solvePose, type P2 } from "./ik";
import type { LayoutKit, Sfx } from "./kit";

// build-with-haters (v3, user 2026-12-07): 3 haters on the ground throw bricks at the builder; the builder catches every one and
// lays it as the next stair, climbing toward the gold flag on the top step (the dashed outline of the whole staircase is on
// screen from frame 0, so the goal reads with the sound off). Story: the haters jeer ("TOO SLOW", "NOT YOU"), then one by one
// give up (~4.2 s), walk off (~9.2 s) and go quiet (~16.5 s); a brick knocks the builder two steps down (~13.5 s, KNOCKED
// DOWN), they get back up and lay the last step at ~18.4 s: 0.4 s celebration on top, then the stamp + prompt overlay.
const WORLD = { w: 1080, h: 2400 }, G = 1700, SB = 1.2, SH = 1.1;
const b_ = (v: number) => (v * SB) / 1.1, h_ = (v: number) => v * SH; // pose offsets were tuned at 1.1 / 1.0
const N = 12, START = 2, STEP_W = 34, STEP_H = 48, SX0 = 474, FLY = 0.75, REC = 1.0, PERIOD = 1.55;
const HX = [160, 280, 400];
const top = (k: number) => G - Math.max(0, k) * STEP_H; // the top of step k (0 = the ground)
const stepX = (k: number) => SX0 + (k - 0.5) * STEP_W; // the middle of step k
const BRICK = { w: 46, h: 24 }; // a flying / carried brick, 2× a real brick at this scale (readable in 0.5 s)

// ── the schedule: when each step is laid, when each brick is thrown and caught ────────────────────────────────────────
type Throw = { h: number; th: number; arrive: number; hit: boolean };
const warp = (r: RaceSpec, t: number) => { const s = r.racers[winnerIndex(r)].slip; return s === undefined || t < s ? t : t < s + REC ? s : t - REC; };
const builtF = (r: RaceSpec, t: number) => {
  const end = r.finish - (r.racers[winnerIndex(r)].slip === undefined ? 0 : REC);
  return START + (N - START) * Math.pow(clamp(warp(r, t) / end), 1.25);
};
const memo = new WeakMap<RaceSpec, { lays: number[]; throws: Throw[] }>();
const plan = (r: RaceSpec) => {
  let p = memo.get(r);
  if (p) return p;
  const lays: number[] = [];
  for (let k = START + 1; k <= N; k++) { let f = 0; while (f < fr(r.finish) && builtF(r, f / TICK) < k - 1e-6) f++; lays.push(f / TICK); }
  const W = r.racers[winnerIndex(r)], slip = W.slip;
  const throws: Throw[] = [{ h: 1, th: -0.45, arrive: -0.45 + FLY, hit: false }]; // a brick is already in the air at frame 0
  r.racers.forEach((x, h) => {
    if (h === winnerIndex(r)) return;
    for (let n = 0; ; n++) {
      const th = 0.35 + h * 0.5 + n * PERIOD;
      if (th > (x.out ?? r.finish) - 0.35 || th + FLY > r.finish - 0.25) break;
      if (slip !== undefined && th + FLY > slip - 0.3 && th + FLY < slip + REC + 0.1) continue;
      throws.push({ h, th, arrive: th + FLY, hit: false });
    }
  });
  if (slip !== undefined) { // the brick that knocks the builder down: thrown by the last hater still there
    const by = r.racers.map((x, h) => ({ x, h })).filter(({ x, h }) => h !== winnerIndex(r) && (x.out ?? 99) > slip).map(({ h }) => h);
    throws.push({ h: by[by.length - 1] ?? 0, th: slip - FLY, arrive: slip, hit: true });
  }
  p = { lays, throws: throws.sort((a, b) => a.th - b.th) };
  memo.set(r, p);
  return p;
};
const builtAt = (r: RaceSpec, t: number) => START + plan(r).lays.filter((T) => T <= t).length;

// ── the builder ───────────────────────────────────────────────────────────────────────────────────────────────────────
const bump = (t: number, c: number, a: number, b: number) => clamp((t - (c - a)) / a) * (1 - clamp((t - c) / b)); // 0 → 1 → 0 round c
const standK = (r: RaceSpec, t: number) => {
  const lays = plan(r).lays, done = lays.filter((T) => T <= t), last = done.length ? done[done.length - 1] : -99;
  let k = builtAt(r, t) - 1 + smooth((t - last) / 0.3);
  const s = r.racers[winnerIndex(r)].slip;
  if (s !== undefined && t >= s && t < s + REC + 0.2) k -= 2 * smooth((t - s) / 0.3) - 2 * smooth((t - s - 0.55) / 0.45);
  return Math.max(1, k);
};
// the base hip / shoulder on (fractional) step k: both feet on the tread, hips over the front half
const baseAt = (k: number) => {
  const k0 = Math.floor(k), u = k - k0, y = lerp(top(k0), top(k0 + 1), u), x = lerp(stepX(k0), stepX(k0 + 1), u);
  return { x, y, hip: [x - 6, y - b_(165)] as P2 };
};
const catchPt = (r: RaceSpec, t: number): P2 => { const b = baseAt(standK(r, t)), sh = shoulderOf(b.hip, 4, 1, SB); return [sh[0] - b_(42), sh[1] - b_(92)]; };
const builder = (r: RaceSpec, f: number) => {
  const t = f / TICK, i = winnerIndex(r), x = r.racers[i], P = plan(r);
  const k = standK(r, t), b = baseAt(k), K = Math.round(k);
  const s = x.slip;
  const knocked = s !== undefined && t >= s && t < s + 0.6;
  if (knocked) { // sitting dazed two steps down, facing down the stairs, hands on the head
    const kk = Math.max(1, Math.round(k)), hip: P2 = [stepX(kk) + 6, top(kk) - b_(24)];
    const pose = solvePose(SB, hip, 14, [[hip[0] - b_(34), hip[1] - b_(168)], [hip[0] - b_(6), hip[1] - b_(176)]], [[stepX(kk - 1) - 6, top(kk - 1)], [stepX(kk - 1) + 8, top(kk - 1)]], -1, 18);
    return { pose, k, feet: top(kk - 1), held: null as P2 | null };
  }
  const lay = Math.max(0, ...P.lays.map((T) => bump(t, T, 0.3, 0.1)));
  const cat = Math.max(0, ...P.throws.filter((h) => !h.hit).map((h) => bump(t, h.arrive, 0.18, 0.25)));
  const won = t >= r.finish ? smooth((t - r.finish) / 0.2) : 0;
  const torso = lerp(lerp(4, -6, cat), 42, lay), hip: P2 = [b.hip[0] + 8 * lay, b.hip[1] + b_(18) * lay];
  const sh = shoulderOf(hip, torso, 1, SB), nx = stepX(K + 1), ny = top(K + 1);
  const mix = (rest: P2, c: P2, l: P2, w: P2): P2 => {
    const a = [lerp(rest[0], c[0], cat), lerp(rest[1], c[1], cat)];
    const q = [lerp(a[0], l[0], lay), lerp(a[1], l[1], lay)];
    return [lerp(q[0], w[0], won), lerp(q[1], w[1], won)];
  };
  const hF = mix([hip[0] + b_(30), hip[1] + b_(26)], [sh[0] - b_(30), sh[1] - b_(98)], [nx + 12, ny - 16], [sh[0] + b_(82), sh[1] - b_(86)]);
  const hB = mix([hip[0] - b_(16), hip[1] + b_(30)], [sh[0] - b_(56), sh[1] - b_(82)], [nx - 8, ny - 18], [sh[0] - b_(70), sh[1] - b_(92)]);
  const pose = solvePose(SB, hip, torso, [hF, hB], [[b.x + 10, b.y], [b.x - 18, b.y]], 1, lerp(lerp(0, -20, cat), 12, lay) - 16 * won);
  const held: P2 | null = lay > 0.25 ? [(hF[0] + hB[0]) / 2, (hF[1] + hB[1]) / 2] : null;
  return { pose, k, feet: b.y, held };
};

// ── the haters ────────────────────────────────────────────────────────────────────────────────────────────────────────
const rankOf = (r: RaceSpec, i: number) => r.racers.map((x, h) => ({ h, at: x.out ?? 99 })).filter((o) => o.h !== winnerIndex(r)).sort((a, b) => a.at - b.at).findIndex((o) => o.h === i);
const releasePt = (h: number): P2 => [HX[h] + h_(78), G - h_(338)];
const hater = (r: RaceSpec, i: number, f: number) => {
  const x = r.racers[i], t = f / TICK, X = HX[i], after = x.out === undefined ? -1 : t - x.out;
  const hip: P2 = [X - h_(3), G - h_(150)], feet: P2[] = [[X + h_(16), G], [X - h_(22), G]];
  if (after < 0) {
    const th = plan(r).throws.find((w) => w.h === i && t >= w.th - 0.45 && t < w.th + 0.45);
    const sh = shoulderOf(hip, 6, 1, SH);
    let hand: P2 = [X + h_(24), G - h_(92)], torso = 6, holding = false;
    if (th) {
      const wind = smooth((t - (th.th - 0.4)) / 0.3), rel = smooth((t - th.th) / 0.12), back = smooth((t - th.th - 0.15) / 0.3);
      const a: P2 = [lerp(X + h_(24), sh[0] - h_(62), wind), lerp(G - h_(92), sh[1] - h_(52), wind)];
      const c: P2 = [lerp(a[0], sh[0] + h_(78), rel), lerp(a[1], sh[1] - h_(76), rel)];
      hand = [lerp(c[0], X + h_(24), back), lerp(c[1], G - h_(92), back)];
      torso = 6 - 12 * wind * (1 - rel) + 14 * rel * (1 - back);
      holding = t < th.th;
    }
    const pose = solvePose(SH, hip, torso, [hand, [X - h_(20), G - h_(118)]], feet, 1, -6);
    return { pose, gone: 0, holding };
  }
  const rank = rankOf(r, i), k = smooth(after / 0.4);
  if (rank === 0) { // gives up: sits down on the ground, head in the hands
    const pose = solvePose(SH, [lerp(X - h_(3), X - h_(20), k), lerp(G - h_(150), G - h_(26), k)], lerp(6, 24, k), [[X + h_(36), G - h_(120) + 40 * k], [X + h_(24), G - h_(112) + 36 * k]], [[X + h_(56) * k + 16 * (1 - k), G], [X + h_(44) * k - 22 * (1 - k), G]], 1, 30 * k);
    return { pose, gone: 0, holding: false };
  }
  if (rank === 1) { // walks off to the left
    const ph = after * 9, dx = -150 * Math.max(0, after - 0.2);
    const pose = solvePose(SH, [X - h_(3) + dx, G - h_(150) + 4 * Math.abs(Math.sin(ph))], -4, [[X - h_(3) + dx - 30 * Math.sin(ph), G - h_(96)], [X - h_(3) + dx + 30 * Math.sin(ph), G - h_(96)]],
      [[X - h_(3) + dx - 28 * Math.sin(ph), G - h_(6) * Math.max(0, Math.cos(ph))], [X - h_(3) + dx + 28 * Math.sin(ph), G - h_(6) * Math.max(0, -Math.cos(ph))]], -1, 8);
    return { pose, gone: clamp((after - 1.0) / 0.8), holding: false };
  }
  // goes quiet: arms drop, head down
  const pose = solvePose(SH, [X - h_(3), G - h_(148)], lerp(6, 14, k), [[X + h_(10), G - h_(70)], [X - h_(14), G - h_(72)]], feet, 1, lerp(-6, 34, k));
  return { pose, gone: 0, holding: false };
};

const stateOf = (r: RaceSpec, i: number, f: number) => {
  if (i === winnerIndex(r)) { const b = builder(r, f); return { pose: b.pose, feet: b.feet, gone: 0, after: -1, held: b.held, holding: false }; }
  const h = hater(r, i, f), x = r.racers[i];
  return { pose: h.pose, feet: G, gone: h.gone, after: x.out === undefined ? -1 : f - fr(x.out), held: null, holding: h.holding };
};
const extent = (r: RaceSpec, i: number, f: number) => {
  const s = stateOf(r, i, f), j = joints(s.pose), R = 22 * j.s;
  const tp = Math.min(j.head[1] - R * (propOf(r.racers[i].name) === "crown" ? 2 : 1.05), j.aF.h[1] - 10, j.aB.h[1] - 10);
  return { s, j, top: tp };
};
const valueOf = (r: RaceSpec, i: number, f: number) => (i === winnerIndex(r) ? `${Math.min(N, builtAt(r, f / TICK))}/${N}` : "");
// pills ride 75 px above the highest point; the builder's stays above their catch (no bouncing pill)
const pillIn = (r: RaceSpec, i: number, f: number) => {
  const e = extent(r, i, f), w = winnerIndex(r);
  const headTop = i === w ? Math.min(e.top, catchPt(r, f / TICK)[1] - 20) : e.top;
  const prio = focusAt(r, f).i === i ? 3 : i === w ? 2.5 : e.s.after >= 0 ? 0 : 2;
  return { x: e.j.head[0], headTop, feetY: e.s.feet, w: pillWidth(r.racers[i].name, valueOf(r, i, f), measure), prio };
};
const followY = (r: RaceSpec, f: number) =>
  followFade(r, f, (gone, at) => fitFollow(r.racers.map((_, i) => i).filter((i) => i === winnerIndex(r) || !gone(i)).map((i) => {
    const p = pillIn(r, i, i === winnerIndex(r) ? f : at(i));
    return { top: p.headTop - PILL.above - PILL_H, bottom: p.feetY + 10 };
  })));
const liveAt = (r: RaceSpec, f: number) => (f >= fr(r.finish) ? `${r.racers[winnerIndex(r)].name} WINS` : `STEP ${Math.min(N, builtAt(r, f / TICK))} OF ${N}`);

const P = (v: number) => Math.round(v * 10) / 10;
const Brick: React.FC<{ x: number; y: number; rot?: number; s?: number; o?: number }> = ({ x, y, rot = 0, s = 1, o = 1 }) => (
  <g transform={`translate(${P(x)} ${P(y)}) rotate(${P(rot)}) scale(${s})`} opacity={o}>
    <rect x={-BRICK.w / 2} y={-BRICK.h / 2} width={BRICK.w} height={BRICK.h} rx={3} fill="#c0582c" stroke="#3b1a0c" strokeWidth={3} />
    <rect x={-BRICK.w / 2 + 4} y={-BRICK.h / 2 + 3} width={BRICK.w - 8} height={5} fill="#e07a48" opacity={0.7} />
  </g>
);

const Scene: React.FC<{ race: RaceSpec }> = ({ race: r }) => {
  const f = useTick(), t = f / TICK, cam = useCam(), Pn = plan(r);
  const w = winnerIndex(r), fin = fr(r.finish), fo = focusAt(r, f), built = builtAt(r, t);
  const ex = r.racers.map((_, i) => extent(r, i, f)), Wj = ex[w].j;
  const accentOf = (i: number) => (fo.i === i ? fo.accent : null);
  const pills = r.racers.map((_, i) => pillIn(r, i, f)), lift = pillLifts((tt) => r.racers.map((_, i) => pillIn(r, i, tt)), f, cam);
  const flagUp = f >= fin ? smooth((f - fin) / 8) : 0, bc = fo.i === w ? ACCENTS[fo.accent] : ACCENTS.cyan;
  return (
    <svg viewBox={`0 0 ${WORLD.w} ${WORLD.h}`} width={WORLD.w} height={WORLD.h} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs>
        <linearGradient id="htSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#151827" /><stop offset="0.7" stopColor="#2a2238" /><stop offset="1" stopColor="#3b2a33" /></linearGradient>
        <linearGradient id="htGround" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a3a2e" /><stop offset="1" stopColor="#1e1814" /></linearGradient>
        <pattern id="htBrick" x={SX0} y={G} width={32} height={22} patternUnits="userSpaceOnUse">
          <rect width={32} height={22} fill="#a84b24" /><path d="M 0 0.5 H 32 M 0 11.5 H 32 M 16 0 V 11 M 0 11 V 22 M 32 11 V 22" stroke="#4a200d" strokeWidth={2.5} />
        </pattern>
      </defs>
      <rect x={0} y={0} width={WORLD.w} height={G} fill="url(#htSky)" />
      {/* a far layer of hazy towers, then a city skyline + a tower crane at dusk behind the site (depth at every camera height) */}
      {Array.from({ length: 9 }).map((_, k) => { const R = rand(k * 23 + 7), h = 700 + R() * 520, x = k * 124 - 30, wdt = 96 + R() * 30; return (
        <g key={`far${k}`} opacity={0.75}><rect x={x} y={G - h} width={wdt} height={h} fill="#262338" />
          {Array.from({ length: Math.floor(h / 46) }).map((_, m) => <rect key={m} x={x + 12 + (m % 3) * 28} y={G - h + 18 + m * 42} width={14} height={10} fill="#c9a6ff" opacity={R() > 0.6 ? 0.28 : 0.06} />)}</g>
      ); })}
      {Array.from({ length: 22 }).map((_, k) => { const R = rand(k * 5 + 1); return <circle key={`st${k}`} cx={R() * 1080} cy={G - 1250 + R() * 500} r={1.5 + R() * 2} fill="#e8e4ff" opacity={0.35 + 0.4 * R()} />; })}
      {Array.from({ length: 12 }).map((_, k) => { const R = rand(k * 11 + 4), h = 260 + R() * 520, x = k * 92 - 10; return (
        <g key={k}><rect x={x} y={G - h} width={84} height={h} fill="#1b1d2b" />
          {Array.from({ length: Math.floor(h / 60) }).map((_, m) => <rect key={m} x={x + 14 + (m % 2) * 34} y={G - h + 24 + m * 56} width={18} height={14} fill="#f6c76a" opacity={R() > 0.55 ? 0.5 : 0.08} />)}</g>
      ); })}
      <g stroke="#2c3044" strokeWidth={8} fill="none"><path d={`M 990 ${G} V ${G - 1080} M 650 ${G - 1040} H 1080 M 990 ${G - 1080} L 650 ${G - 1040} M 990 ${G - 1080} L 1080 ${G - 1040}`} /></g>
      <rect x={0} y={G} width={WORLD.w} height={WORLD.h - G} fill="url(#htGround)" />
      <line x1={0} y1={G} x2={WORLD.w} y2={G} stroke="#7a6350" strokeWidth={4} />
      {/* the staircase: the laid steps in brick, the steps still to build as a dashed blueprint, the gold flag on the top step */}
      {Array.from({ length: N }).map((_, m) => {
        const k = m + 1, x0 = SX0 + m * STEP_W, laid = k <= built, T = k > START ? Pn.lays[k - START - 1] : -9, drop = laid ? 1 - smooth((t - T) / 0.18) : 0;
        return laid
          ? <rect key={k} x={x0} y={P(top(k) - 30 * drop)} width={STEP_W + 0.5} height={G - top(k)} fill="url(#htBrick)" stroke="#3b1a0c" strokeWidth={2} />
          : <rect key={k} x={x0 + 2} y={top(k) + 2} width={STEP_W - 4} height={G - top(k) - 4} fill={rgba(bc, 0.05)} stroke={rgba(bc, 0.55)} strokeWidth={2.5} strokeDasharray="8 7" />;
      })}
      <line x1={SX0 + N * STEP_W - 6} y1={top(N)} x2={SX0 + N * STEP_W - 6} y2={top(N) - 130} stroke="#d9dde6" strokeWidth={6} strokeLinecap="round" />
      <path d={`M ${SX0 + N * STEP_W - 6} ${top(N) - 128} l -66 ${P(16 + 6 * Math.sin(f / 5))} l 66 ${P(16 - 6 * Math.sin(f / 5))} Z`} fill={`rgb(${ACCENTS.gold})`}
        style={{ filter: `drop-shadow(0 0 ${P(8 + 18 * flagUp)}px ${rgba(ACCENTS.gold, 0.9)})` }} />
      <GoldenSpot x={stepX(N)} y={top(N)} at={fin} top={top(N) - 700} />
      {/* the spare bricks the builder has caught, stacked on the step behind them */}
      {(() => {
        const caught = Pn.throws.filter((h) => !h.hit && h.arrive + 0.25 <= t).length, n = Math.min(4, Math.max(0, START + caught - (built - START)));
        const k = Math.max(0, Math.round(standK(r, t)) - 2), bx = k ? stepX(k) : SX0 - 40;
        return Array.from({ length: n }).map((_, m) => <Brick key={m} x={bx + (m % 2 ? 6 : -6)} y={top(k) - BRICK.h / 2 - m * (BRICK.h - 2)} rot={m % 2 ? 4 : -3} s={0.8} />);
      })()}
      {r.racers.map((x, i) => {
        const e = ex[i], s = e.s, out = s.after >= 0, fade = aboveHud(cam, e.top) * (1 - s.gone);
        if (fade <= 0.01) return null;
        const lying = i !== w && out ? smooth(s.after / 12) : 0;
        return (
          <g key={i} opacity={fade}>
            <Racer pose={s.pose} color={x.color} focus={accentOf(i)} glow={i === w && f >= fin ? 1.6 : out ? 0 : 0.9} dim={out ? lerp(1, 0.6, lying) : 1} groundY={s.feet}
              strain={strainOf(r, i, f)} prop={propOf(x.name)} rage={rageOf(r, i, f)} lost={out ? s.after : -1} />
            {s.holding && <Brick x={e.j.aF.h[0]} y={e.j.aF.h[1] - 6} rot={-10} />}
            {s.held && <Brick x={s.held[0]} y={s.held[1] + 4} />}
            {out && i !== w && <Smoke x={HX[i]} y={G - 8} at={fr(x.out!)} seed={i + 3} n={6} scale={0.8} />}
            {(x.bubbles ?? []).map((bb, k) => <Bubble key={k} x={e.j.head[0] + 16} y={e.j.head[1] - 30} text={bb.text} at={fr(bb.at)} side={1} />)}
          </g>
        );
      })}
      {/* the bricks in the air: an arc from the hater's throwing hand to the builder's raised hands (or their head) */}
      {Pn.throws.map((h, k) => {
        if (t < h.th || t > h.arrive) return null;
        const u = (t - h.th) / FLY, a = releasePt(h.h), bj = h.hit ? joints(builder(r, fr(h.arrive) - 1).pose).head : catchPt(r, h.arrive);
        const x = lerp(a[0], bj[0], u), y = lerp(a[1], bj[1], u) - 260 * 4 * u * (1 - u);
        return <Brick key={k} x={x} y={y} rot={u * 540} />;
      })}
      {r.racers[w].slip !== undefined && (() => { const hd = joints(builder(r, fr(r.racers[w].slip!) - 1).pose).head; return <Impact x={hd[0]} y={hd[1]} at={fr(r.racers[w].slip!)} size={1} />; })()}
      <WinBurst x={(Wj.sh[0] + Wj.hip[0]) / 2} y={(Wj.sh[1] + Wj.hip[1]) / 2} at={fin} />
      {r.racers.map((x, i) => (
        <HeadPill key={`p${i}`} x={pills[i].x} headTop={pills[i].headTop} feetY={pills[i].feetY} lift={lift[i]} name={x.name} value={valueOf(r, i, f)}
          color={x.color} focus={accentOf(i)} out={i !== w && ex[i].s.after >= 0} gone={Math.max(pillGone(i === w ? undefined : x.out, r.finish, t), ex[i].s.gone)}
          popAge={i === w ? popAgeOf((tt) => builtAt(r, tt / TICK), f) : undefined} />
      ))}
      {void mute}
    </svg>
  );
};

export const haters: LayoutKit = {
  Scene,
  pos: (r, i, f) => { const j = joints(stateOf(r, i, f).pose); return { x: (j.hip[0] + 540) / 2, y: (j.hip[1] + j.sh[1]) / 2 - 40 }; },
  wide: (r, f) => glide((t) => ({ x: 540, y: followY(r, t) }), f),
  world: () => WORLD,
  live: liveAt, // "STEP 2 OF 12" → "STEP 12 OF 12" → "HABIT WINS"
  milestone: liveAt,
  impacts: (r) => [...r.racers.filter((x) => x.out !== undefined).map((x) => fr(x.out!)), ...r.racers.filter((x) => x.slip !== undefined).map((x) => fr(x.slip!)), fr(r.finish)],
  sfx: (r) => {
    const out: Sfx[] = [], Pn = plan(r);
    Pn.throws.forEach((h) => {
      if (h.th > 0) out.push({ name: "air-whoosh", at: fr(h.th), volume: 0.22 });
      if (!h.hit && h.arrive > 0) out.push({ name: "tap", at: fr(h.arrive), volume: 0.35 });
    });
    Pn.lays.forEach((T) => out.push({ name: "clank", at: fr(T), volume: 0.3 }, { name: "soft-pop", at: fr(T), volume: 0.3 }));
    r.racers.forEach((x) => {
      if (x.out !== undefined) out.push({ name: "day100-drop", at: fr(x.out), volume: 0.65 }, { name: "whoosh", at: fr(x.out) + 4, volume: 0.35 });
      if (x.slip !== undefined) out.push({ name: "crash", at: fr(x.slip), volume: 0.85 }, { name: "sub-drop", at: fr(x.slip), volume: 0.6 });
    });
    out.push({ name: "deep-hit", at: fr(r.finish), volume: 0.9 }, { name: "chime", at: fr(r.finish) + 4, volume: 0.7 });
    return out;
  },
};
