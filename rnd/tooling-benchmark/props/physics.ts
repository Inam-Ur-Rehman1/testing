// Pure, deterministic prop motion for the Dec 19 tooling prep (Morning Sync item d). Every function is a function of
// time only (no state, no random draws), so a frame renders the same in any order and a prop never vanishes: before its
// start it sits at its first position, after its end it stays at rest. Units: metres, seconds.

export type V2 = { x: number; y: number };

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x: number) => {
  const k = clamp(x);
  return k * k * (3 - 2 * k);
};

// ---------- (b) modular brick wall: row-by-row drop-in with a snap ----------
export type BrickSlot = { row: number; col: number; start: number; x: number; y: number; w: number };

// Running-bond wall: odd rows shift by half a brick and carry a half brick at each end, so the edges stay flush.
// Bricks drop in row by row, left to right, `step` seconds apart; the next row starts `rowGap` after the last brick.
export function wallPlan(rows: number, cols: number, brick: { w: number; h: number; gap: number }, t0: number, step: number, rowGap = 0) {
  if (rows < 1 || cols < 1 || !(step > 0)) throw Error("wallPlan needs rows, cols >= 1 and a positive step");
  const slots: BrickSlot[] = [];
  const pitch = brick.w + brick.gap;
  const width = cols * pitch - brick.gap;
  let t = t0;
  for (let row = 0; row < rows; row++) {
    const y = brick.h / 2 + row * (brick.h + brick.gap);
    const widths = row % 2 === 0 ? Array(cols).fill(brick.w)
      : [brick.w / 2 - brick.gap / 2, ...Array(cols - 1).fill(brick.w), brick.w / 2 - brick.gap / 2];
    let left = -width / 2;
    widths.forEach((w, col) => {
      slots.push({ row, col, start: t, x: left + w / 2, y, w });
      left += w + brick.gap;
      t += step;
    });
    t += rowGap;
  }
  return slots;
}

// A brick falls `height` metres in `fall` seconds (gravity-like ease-in), lands, squashes, and settles with one small
// rebound. `snap` is the seconds since touchdown (negative before), which drives the dust puff and the SFX frame.
export function brickDrop(t: number, start: number, { fall = 0.24, height = 0.55, rebound = 0.035, settle = 0.16 } = {}) {
  const s = t - start;
  if (s <= 0) return { lift: height, squash: 0, snap: s - fall, landed: false, alpha: 0 };
  if (s < fall) {
    const k = s / fall;
    return { lift: height * (1 - k * k), squash: 0, snap: s - fall, landed: false, alpha: Math.min(1, s / 0.06) };
  }
  const a = s - fall;
  const hop = a < settle ? rebound * Math.sin(Math.PI * a / settle) * (1 - a / settle) : 0;
  const squash = a < 0.08 ? 0.18 * Math.sin(Math.PI * a / 0.08) : 0;
  return { lift: hop, squash, snap: a, landed: true, alpha: 1 };
}

// Dust puff after a touchdown: ring radius, rise and opacity for `snap` seconds since contact (gone after `life`).
export function dustPuff(snap: number, life = 0.55) {
  if (snap < 0 || snap > life) return { radius: 0, rise: 0, opacity: 0 };
  const k = snap / life;
  return { radius: 0.05 + 0.22 * (1 - (1 - k) ** 2), rise: 0.06 * k, opacity: 0.75 * (1 - k) ** 1.5 };
}

// ---------- (b)/(c) thrown block: ballistic flight, bounce off a vertical face, land, rest ----------
export type Throw = { t0: number; p0: V2; v0: V2 };
export type Barrier = { x: number; top: number; bottom?: number; side: 1 | -1 }; // side = the face's outward normal (x)

const G = 9.8;
const DT = 1 / 480;

// Simulated at a fixed 480 Hz from t0, so it is deterministic and frame-order independent. The block reflects off the
// barrier face with restitution `e`, then bounces once or twice on the floor and slides to rest. It never passes
// through the face and never leaves the floor once at rest.
export function thrown(t: number, th: Throw, floor: number, barrier: Barrier | null, { half = 0.05, e = 0.42, floorE = 0.3, friction = 3.5 } = {}) {
  let p = { ...th.p0 };
  let v = { ...th.v0 };
  let spin = -Math.sign(th.v0.x || 1) * 9;
  let angle = 0;
  let hit = -1;
  let rest = -1;
  const steps = Math.max(0, Math.floor((t - th.t0) / DT));
  for (let i = 0; i < steps && rest < 0; i++) {
    const now = th.t0 + (i + 1) * DT;
    v.y -= G * DT;
    p = { x: p.x + v.x * DT, y: p.y + v.y * DT };
    angle += spin * DT;
    if (barrier && hit < 0) {
      const face = barrier.x + barrier.side * half;
      const crossed = barrier.side > 0 ? p.x < face : p.x > face;
      if (crossed && p.y - half < barrier.top && p.y + half > (barrier.bottom ?? -Infinity)) {
        p.x = face;
        v = { x: -v.x * e, y: v.y * 0.6 + 0.4 };
        spin = -spin * 0.7;
        hit = now;
      }
    }
    if (p.y - half <= floor) {
      p.y = floor + half;
      if (Math.abs(v.y) > 0.6) {
        v = { x: v.x * 0.7, y: -v.y * floorE };
        spin *= 0.5;
      } else {
        v.y = 0;
        const slow = friction * DT;
        v.x = Math.abs(v.x) <= slow ? 0 : v.x - Math.sign(v.x) * slow;
        spin *= 0.9;
        angle += (Math.round(angle / (Math.PI / 2)) * (Math.PI / 2) - angle) * 0.08; // settles flat on a face
        if (v.x === 0) rest = now;
      }
    }
  }
  if (rest >= 0) angle = Math.round(angle / (Math.PI / 2)) * (Math.PI / 2);
  return { p, angle, hit, rest, flying: t > th.t0 && rest < 0 };
}

// ---------- (c) handheld toss: held in the hand, released, flies to a target in `flight` seconds ----------
// v0 is solved so the arc starts exactly at the release-frame hand position (no pop) and reaches `target` after
// `flight` seconds. Before release the block simply follows the hand.
export function tossLaunch(release: number, hand: V2, target: V2, flight: number): Throw {
  if (!(flight > 0)) throw Error("tossLaunch needs a positive flight time");
  return {
    t0: release,
    p0: { ...hand },
    v0: { x: (target.x - hand.x) / flight, y: (target.y - hand.y + 0.5 * G * flight * flight) / flight },
  };
}

// ---------- (d) label morph: DISCIPLINE → OBSESSION tint fade ----------
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export function mixHex(a: string, b: string, k: number) {
  const x = hex(a), y = hex(b), m = clamp(k);
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * m).toString(16).padStart(2, "0")).join("");
}

// One morph: the old word holds, both words cross over `dur` seconds (old blurs out and rises, new sharpens in from
// below), a glow peaks mid-swap and settles to `rest` glow on the new word; the tint follows the same ease.
export function morph(t: number, at: number, dur = 0.5, rest = 0.55) {
  const k = smooth((t - at) / dur);
  const flash = Math.exp(-(((t - at - dur * 0.5) / (dur * 0.45)) ** 2));
  return { k, out: 1 - smooth((t - at) / (dur * 0.6)), in: smooth((t - at - dur * 0.4) / (dur * 0.6)), glow: Math.max(flash, rest * k) };
}
