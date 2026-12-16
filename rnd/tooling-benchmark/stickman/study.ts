import { Vector3 } from "three";
import type { Pose } from "./rig";

export const cast = [
  { role: "hero", x: 298, facing: 1, accent: "#51edff" },
  { role: "rival", x: 682, facing: -1, accent: "#ff9856" },
] as const;
export const zoom = 525;
export const turn = 0.31;
export const duration = 120;

// Both actors perform the same planted squat and recovery. No accumulated
// state, so frame 0 and a seek back to it give the same starting positions.
export function studyPose(frame: number, facing: 1 | -1): Pose {
  const phase = frame * 2 * Math.PI / duration;
  const depth = (1 - Math.cos(phase)) / 2;
  const hip = new Vector3(0, 0.962 - depth * 0.315, -0.14 * depth);
  const targets = (side: number) => ({
    ankle: new Vector3(side * 0.164, 0.063, 0),
    footYaw: side * 0.32,
    hand: hip.clone().add(new Vector3(side * (side === facing ? 0.22 - depth * 0.09 : 0.26),
      -0.115 + depth * 0.46, 0.132 + depth * 0.42)),
  });
  return {
    hip, lean: 0.025 + depth * 0.39,
    headPitch: -0.04 + depth * 0.08,
    headYaw: facing * (0.68 * depth - turn),
    left: targets(1), right: targets(-1),
    blink: Math.max(0, 1 - Math.abs(frame - 83) / 4),
  };
}
