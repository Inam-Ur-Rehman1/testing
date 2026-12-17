import { test } from "node:test";
import assert from "node:assert/strict";
import { motion, hits, frames, breach, gatePanel } from "./motion.ts";
import { solve } from "../tooling-benchmark/stickman/rig.ts";

test("two lanes clear without hazard contact, with a continuous lift", () => {
  let previous = 0;
  for (let frame = 0; frame < frames; frame++) {
    const t = frame / 60;
    for (const steady of [true, false]) {
      const m = motion(t, steady);
      const body = solve(m.pose);
      const points = [
        body.hip,
        body.head,
        body.chest,
        ...body.sides.flatMap((s) => [
          s.arm.end,
          s.leg.end,
          s.arm.joint,
          s.leg.joint,
        ]),
      ];
      for (const p of points) {
        const x = m.travel + p.z;
        assert.ok(x - 0.18 > m.wall + 0.27, `wall at ${frame}`);
      }
      if (steady) {
        assert.ok(m.lift >= previous);
        previous = m.lift;
        if (t >= 1.72 && t < 19.6) {
          for (const side of body.sides) {
            assert.ok(
              Math.abs(m.travel + side.arm.end.z - 0.38) < 0.01,
              `grip at ${frame}`,
            );
          }
        }
        if (Math.abs(m.travel + body.head.z - 0.565) < 0.31) {
          assert.ok(body.head.y + 0.18 < m.lift, `clearance at ${frame}`);
        }
      }
    }
  }
  assert.equal(previous, 1.58);
});
test("every strike reaches the gate and both actors finish on the exit side", () => {
  assert.equal(hits.length, 17);
  for (const h of hits) {
    const m = motion(h, false);
    const hands = solve(m.pose).sides.map((s) => m.travel + s.arm.end.z);
    assert.ok(Math.abs(Math.max(...hands) - 0.43) < 0.01);
  }
  assert.equal(breach, 22.35);
  for (const steady of [true, false])
    assert.ok(motion(32, steady).travel > 1.5);
});

test("all seven rails stay supported and clear the lane after the breach", () => {
  for (let i = 0; i < 7; i++) {
    const start = gatePanel(i, breach, false, 0);
    assert.deepEqual(gatePanel(i, breach, true, 0), start);
    const rest = gatePanel(i, breach + 1, false, 0);
    assert.deepEqual(gatePanel(i, frames / 60, false, 0), rest);
    assert.equal(rest.y, 0.148 + (i % 4) * 0.296);
    for (let f = 0; f <= 60; f++) {
      const t = breach + f / 60;
      const p = gatePanel(i, t, false, 0);
      assert.ok(p.y >= 0.148 && p.y <= start.y);
      if (f >= 23) assert.ok(p.z + 0.134 < -0.3);
      if (i > 0) {
        const below = gatePanel(i - 1, t, false, 0);
        assert.ok(p.y - below.y >= 0.296 - 1e-8 || p.x - below.x >= 1.06);
      }
    }
  }
});
