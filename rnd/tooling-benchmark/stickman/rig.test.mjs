import assert from "node:assert/strict";
import test from "node:test";
import { Vector3 } from "three";
import { ANKLE_HEIGHT, ARM, LEG, bend, solve } from "./rig.ts";
import { cast, duration, studyPose, turn, zoom } from "./study.ts";

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-8, actual + " differs from " + expected);
}

function checkBones({ root, joint, end }, length) {
  close(root.distanceTo(joint), length);
  close(joint.distanceTo(end), length);
}

test("parallel poles, fully folded and unreachable targets keep both bones rigid", () => {
  const root = new Vector3(1, 2, 3);
  for (const step of [new Vector3(), new Vector3(0, -0.2, 0), new Vector3(0, 0, 0.3), new Vector3(5, 2, 1)]) {
    const target = root.clone().add(step);
    const chain = bend(root, target, step, ARM);
    checkBones(chain, ARM);
    close(chain.end.distanceTo(root), Math.min(step.length(), 2 * ARM));
    assert.deepEqual(target, root.clone().add(step));
  }
});

test("the pole chooses the bend side and seeks reproduce a pose", () => {
  const pose = studyPose(0, 1);
  const first = solve(pose);
  const knee = bend(new Vector3(), new Vector3(0, -0.7, 0), new Vector3(0, 0, 1), LEG);
  assert.ok(knee.joint.z > 0);
  solve(studyPose(60, -1));
  assert.deepEqual(solve(pose), first);
  assert.deepEqual(solve(studyPose(0, 1)), first);
});

test("both sides start level and keep planted feet, separated limbs and equal reach", () => {
  assert.deepEqual(cast.map(({ role }) => role), ["hero", "rival"]);
  for (let frame = 0; frame < duration; frame++) {
    const [hero, rival] = cast.map(({ facing, x }) => {
      const pose = studyPose(frame, facing);
      const rig = solve(pose);
      const start = studyPose(0, facing);
      const project = (p) => x + zoom * (p.x * Math.cos(turn) + facing * p.z * Math.sin(turn));
      for (const [i, { arm, leg }] of rig.sides.entries()) {
        const side = i ? "right" : "left";
        checkBones(arm, ARM);
        checkBones(leg, LEG);
        close(leg.end.y, ANKLE_HEIGHT);
        close(leg.end.distanceTo(start[side].ankle), 0);
        close(arm.end.distanceTo(pose[side].hand), 0);
        for (const chain of [arm, leg]) {
          for (const [point, radius] of [[chain.root, 0.05], [chain.joint, 0.044], [chain.end, 0.051]]) {
            const px = project(point);
            assert.ok(px - radius * zoom >= 100 && px + radius * zoom <= 880);
            assert.ok(facing * (490 - px) > radius * zoom, "limbs cross at frame " + frame);
          }
        }
      }
      return rig;
    });
    close(hero.head.y, rival.head.y);
    close(hero.hip.y, rival.hip.y);
  }
});
