// Shared 2-link IK for the v3 layouts (the-mine, build-with-haters): place a stickman's hands and feet on exact points
// (a pick on the rock, a brick in both hands, feet on a stair) instead of hand-tuned angles.
// Rig convention (src/templates/viral/rig.tsx): 0° = straight down, + = toward the facing side.
import type { Limb, Pose } from "../viral/rig";
import { clamp } from "./spec";

export type P2 = number[];
export const LEN = { torso: 112, upper: 62, fore: 58, thigh: 80, shin: 76, neck: 41 } as const;
const D = Math.PI / 180;

export const ik = (a: P2, tgt: P2, l1: number, l2: number, facing: number, knee: boolean): Limb => {
  const dx = (tgt[0] - a[0]) * facing, dy = tgt[1] - a[1];
  const d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 1, (l1 + l2) * 0.999), th = Math.atan2(dx, dy) / D;
  const al = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) / D, be = Math.acos(clamp((l2 * l2 + d * d - l1 * l1) / (2 * l2 * d), -1, 1)) / D;
  return knee ? [th + al, al + be] : [th - al, al + be];
};
export const shoulderOf = (hip: P2, torso: number, facing: number, s: number): P2 =>
  [hip[0] + Math.sin(torso * D) * LEN.torso * s * facing, hip[1] - Math.cos(torso * D) * LEN.torso * s];
// a full pose from the hip, the torso lean and the hand / foot targets ([front, back])
export const solvePose = (s: number, hip: P2, torso: number, hands: P2[], feet: P2[], facing: 1 | -1 = 1, head = 0): Pose => {
  const sh = shoulderOf(hip, torso, facing, s);
  return { x: hip[0], y: hip[1], scale: s, torso, head, facing,
    armF: ik(sh, hands[0], LEN.upper * s, LEN.fore * s, facing, false), armB: ik(sh, hands[1], LEN.upper * s, LEN.fore * s, facing, false),
    legF: ik(hip, feet[0], LEN.thigh * s, LEN.shin * s, facing, true), legB: ik(hip, feet[1], LEN.thigh * s, LEN.shin * s, facing, true) };
};
// the unit vector of a rig angle (degrees) for a facing
export const dirOf = (deg: number, facing: number): P2 => [Math.sin(deg * D) * facing, Math.cos(deg * D)];
