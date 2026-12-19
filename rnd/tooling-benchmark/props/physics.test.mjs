import assert from "node:assert/strict";
import test from "node:test";
import { brickDrop, dustPuff, mixHex, morph, thrown, tossLaunch, wallPlan } from "./physics.ts";

const BRICK = { w: 0.3, h: 0.14, gap: 0.012 };

test("wall plan drops row by row, left to right, with flush running-bond edges", () => {
  const plan = wallPlan(3, 5, BRICK, 1, 0.1, 0.2);
  assert.equal(plan.length, 5 + 6 + 5);
  for (let i = 1; i < plan.length; i++) {
    assert.ok(plan[i].start > plan[i - 1].start);
    assert.ok(plan[i].row >= plan[i - 1].row);
    if (plan[i].row === plan[i - 1].row) assert.ok(plan[i].x > plan[i - 1].x);
  }
  const edge = (row, side) => {
    const r = plan.filter((s) => s.row === row);
    return side < 0 ? Math.min(...r.map((s) => s.x - s.w / 2)) : Math.max(...r.map((s) => s.x + s.w / 2));
  };
  for (const row of [1, 2]) {
    assert.ok(Math.abs(edge(row, -1) - edge(0, -1)) < 1e-9);
    assert.ok(Math.abs(edge(row, 1) - edge(0, 1)) < 1e-9);
  }
  assert.throws(() => wallPlan(0, 3, BRICK, 0, 0.1));
});

test("a brick falls, snaps once and stays put (never below its seat, never hidden after landing)", () => {
  let landedAt = null;
  for (let f = 0; f < 120; f++) {
    const t = f / 60;
    const d = brickDrop(t, 0.5);
    assert.ok(d.lift >= -1e-12 && d.lift <= 0.55 + 1e-12);
    if (d.landed) {
      landedAt ??= t;
      assert.equal(d.alpha, 1);
    }
  }
  assert.ok(Math.abs(landedAt - 0.75) < 1 / 60);
  const late = brickDrop(3, 0.5);
  assert.deepEqual([late.lift, late.squash, late.alpha, late.landed], [0, 0, 1, true]);
});

test("dust puff only after touchdown and gone after its life", () => {
  assert.equal(dustPuff(-0.01).opacity, 0);
  assert.ok(dustPuff(0.05).opacity > 0.5);
  assert.equal(dustPuff(0.6).opacity, 0);
});

test("a thrown block bounces off the wall face, never passes through, and comes to rest on the floor", () => {
  const th = { t0: 1, p0: { x: 2, y: 1 }, v0: { x: -4, y: 1.5 } };
  const wall = { x: 0.2, top: 1.4, side: 1 };
  let prev = thrown(1, th, 0, wall);
  let hit = -1;
  for (let f = 0; f < 600; f++) {
    const s = thrown(1 + f / 60, th, 0, wall);
    assert.ok(s.p.x >= wall.x + 0.05 - 1e-9, `inside the wall at ${f}`);
    assert.ok(s.p.y >= 0.05 - 1e-9);
    assert.ok(Number.isFinite(s.p.x) && Number.isFinite(s.angle));
    if (s.hit > 0) hit = s.hit;
    prev = s;
  }
  assert.ok(hit > 1 && hit < 1.6, "hits the face early in flight");
  assert.ok(prev.rest > 0, "comes to rest");
  const later = thrown(12, th, 0, wall);
  assert.deepEqual(later.p, prev.p);
  assert.equal(later.angle % (Math.PI / 2), 0);
});

test("a block over the top of the wall does not bounce", () => {
  const s = thrown(1.4, { t0: 1, p0: { x: 2, y: 2.4 }, v0: { x: -4, y: 0.5 } }, 0, { x: 0.2, top: 1.4, side: 1 });
  assert.equal(s.hit, -1);
});

test("toss starts exactly at the release hand position and reaches the target on time", () => {
  const hand = { x: 1.1, y: 1.3 };
  const th = tossLaunch(2, hand, { x: -0.3, y: 1.0 }, 0.5);
  const at0 = thrown(2, th, -10, null);
  assert.deepEqual(at0.p, hand);
  const end = thrown(2.5, th, -10, null);
  assert.ok(Math.abs(end.p.x + 0.3) < 0.02 && Math.abs(end.p.y - 1.0) < 0.03);
  assert.throws(() => tossLaunch(0, hand, hand, 0));
});

test("label morph: tint endpoints, crossover, glow settles to its rest level", () => {
  assert.equal(mixHex("#ffffff", "#ff2b3d", 0), "#ffffff");
  assert.equal(mixHex("#ffffff", "#ff2b3d", 1), "#ff2b3d");
  assert.equal(mixHex("#000000", "#ffffff", 2), "#ffffff");
  const before = morph(0, 1), mid = morph(1.25, 1), after = morph(3, 1);
  assert.deepEqual([before.k, before.out, before.in], [0, 1, 0]);
  assert.ok(mid.glow > 0.9);
  assert.deepEqual([after.k, after.out, after.in], [1, 0, 1]);
  assert.ok(Math.abs(after.glow - 0.55) < 1e-6);
});
