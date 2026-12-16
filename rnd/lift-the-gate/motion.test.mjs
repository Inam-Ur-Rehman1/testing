import { test } from "node:test";
import assert from "node:assert/strict";
import { motion, hits, frames, breach } from "./motion.ts";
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
