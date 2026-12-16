import { Vector3 } from "three";
import type { Pose } from "./rig";

export const cast = [
  { role: "hero", x: 298, facing: 1, accent: "#51edff" },
  { role: "rival", x: 682, facing: -1, accent: "#ff9856" },
] as const;
export const zoom = 525;
export const turn = 0.31;
export const duration = 240;

// Mirrored squat, recovery and hand-to-heart nod. Use only the requested
// frame so out-of-order renders and seeks reproduce the same pose.
export function studyPose(frame: number, facing: 1 | -1): Pose {
  const depth = (1 - Math.cos(Math.min(frame, 120) * Math.PI / 60)) / 2;
  const reach = (1 - Math.cos(Math.max(0, frame - 120) * Math.PI / 60)) / 2;
  const nod = Math.max(0, 1 - Math.abs(frame - 180) / 22);
  const hip = new Vector3(0, 0.962 - depth * 0.315, -0.14 * depth);
  const targets = (side: number) => ({
    ankle: new Vector3(side * 0.164, 0.063, 0),
    footYaw: side * 0.32,
    hand: hip.clone().add(new Vector3(side * (side === facing ? 0.22 - depth * 0.09 : 0.26),
      -0.115 + depth * 0.46, 0.132 + depth * 0.42)),
  });
  const left = targets(1);
  const right = targets(-1);
  const lead = facing === 1 ? left : right;
  lead.hand.lerp(hip.clone().add(new Vector3(-facing * 0.09, 0.355, 0.152)), reach);
  // Arc forward to clear the torso before bringing the fist back to the chest.
  lead.hand.z += Math.sin(reach * Math.PI) * 0.285;
  const elbowPole = new Vector3(0.45 * facing, -0.5, -1)
    .lerp(new Vector3(0.62 * facing, -1, 0.25), reach);
  return {
    hip, lean: 0.025 + depth * 0.39,
    headPitch: -0.04 + depth * 0.08 + 0.16 * Math.sin(nod * Math.PI / 2) ** 2,
    headYaw: facing * (0.68 * depth - turn),
    left: { ...left, elbowPole: facing === 1 ? elbowPole : undefined },
    right: { ...right, elbowPole: facing === -1 ? elbowPole : undefined },
    blink: Math.max(0, 1 - Math.abs(frame - 83) / 4),
  };
}
