import test from "node:test";
import assert from "node:assert/strict";
import { CatmullRomCurve3 } from "three";
import { kinetic } from "./kinetic.ts";
import { solve } from "./rig.ts";
import { crateLift } from "./lift.ts";
import { stairClimb } from "./climb.ts";
import { pushPull } from "./pushPull.ts";
import { digCycle } from "./dig.ts";
import { collapseReset } from "./reset.ts";
import { triumphCycle } from "./triumph.ts";

test("camera holds endpoints, tracks a point, eases and snaps independently", () => {
  const shots = [
    { frame: 5, x: 0, y: 0, zoom: 1 },
    { frame: 15, x: 1, y: 2, zoom: 3, move: "snap" },
    { frame: 25, x: 3, y: 0, zoom: 3, move: "whip" },
  ];
  assert.deepEqual(kinetic(-1, shots), kinetic(5, shots));
  assert.deepEqual(kinetic(100, shots), kinetic(25, shots));
  assert.equal(kinetic(15, shots).y, -6);
  assert.ok(kinetic(10, shots).zoom > 2.9);
  assert.ok(kinetic(17, shots).x > -3.1);
  assert.equal(kinetic(20, shots).x, -6);
  assert.throws(() => kinetic(0, [shots[1], shots[0]]));
});
test("impact is seekable, pixel bounded and stops on the specified frame", () => {
  for (const frames of [2, 3, 4])
    for (let f = 0; f < 9; f++) {
      const args = [
        [{ frame: 0, x: 0, y: 0, zoom: 1 }],
        [{ frame: 2, frames, pixels: 9 }],
        365,
      ];
      const { x, y } = kinetic(f, ...args);
      const length = Math.hypot(x, y) * 365;
      assert.ok(length <= 9.00001);
      assert.equal(length > 0, f >= 2 && f < 2 + frames);
      assert.deepEqual(kinetic(f, ...args), { x, y, zoom: 1 });
    }
});
for (const motion of [
  crateLift,
  stairClimb,
  pushPull,
  digCycle,
  collapseReset,
  triumphCycle,
]) {
  test(
    motion.name + " sleeve and cuff clear head and grip through both leads",
    () => {
      for (const lead of [-1, 1])
        for (let i = 0; i <= 240; i++) {
          const { pose } = motion(i / 120, { lead, effort: 1 });
          const { head, sides } = solve(pose);
          for (const { arm } of sides) {
            const cuff = arm.joint.clone().lerp(arm.end, 0.84);
            assert.ok(cuff.distanceTo(arm.end) > 0.047);
            const path = new CatmullRomCurve3([
              arm.root,
              arm.root.clone().lerp(arm.joint, 0.32),
              arm.joint,
              arm.joint.clone().lerp(arm.end, 0.78),
            ]);
            for (const p of path.getPoints(24))
              assert.ok(p.distanceTo(head) > 0.195 + 0.044);
          }
        }
    },
  );
}
