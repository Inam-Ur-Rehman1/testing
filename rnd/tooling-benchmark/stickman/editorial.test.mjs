import assert from "node:assert/strict";
import test from "node:test";
import { pose } from "./editorial/motion.ts";

test("both actors start together, react and settle together", () => {
  for (const frame of [0, 239]) {
    const a = pose(frame, true), b = pose(frame, false);
    for (const key of Object.keys(a)) assert.ok(a[key] === b[key], key);
  }
  assert.deepEqual([0, 54, 80, 131, 175].map(f => pose(f, true).mood),
    ["calm", "shock", "panic", "grit", "worried"]);
  assert.equal(pose(115, false).sip, 1);
  assert.equal(pose(127, true).slam, 1);
});

test("all beats keep hands below the HUD and above the caption", () => {
  for (let f = 0; f < 240; f++) {
    for (const stressed of [true, false]) {
      const p = pose(f, stressed);
      assert.ok(p.eye > 0 && p.eye <= 1);
      assert.ok(p.y + p.handY > 430 && p.y + p.handY < 1450);
      assert.ok(Math.abs(p.tilt) <= 10);
    }
  }
});
