import { Vector3 } from "three";
import type { Pose } from "../tooling-benchmark/stickman/rig";

export const frames = 2130;
export const hits = [
  2.32, 4.13, 6.25, 8.02, 9.54, 11.15, 12.4, 13.77, 15.01, 16.19, 17.28, 18.32,
  19.26, 20.04, 20.79, 21.47, 22.35,
];
export const breach = hits[hits.length - 1];
export function ease(t: number, a: number, b: number) {
  const u = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

export function motion(t: number, steady: boolean) {
  const start = steady ? 19.6 : breach;
  const progress = ease(t, start, start + (steady ? 3.25 : 1.6));
  const step = progress * Math.PI * 4;
  const reach = ease(t, 0, 1.72);
  const lift = steady ? 1.58 * ease(t, 1.5, 19.4) : 0;
  const slip = steady ? ease(t, 19.45, 20.25) - ease(t, 22.25, 23.3) : 0;
  const spent = steady ? 0 : ease(t, 24, 25.2);
  const pulse = hits.reduce(
    (v, h) => Math.max(v, ease(t, h - 0.27, h) - ease(t, h, h + 0.32)),
    0,
  );
  const attack = steady ? 0 : pulse;
  const handOff = ease(t, start, start + 0.32);
  const travel = -0.18 + 1.87 * progress + 0.058 * attack;
  const tension = Math.sin(4 * t) * 0.022;
  const hipY =
    0.9 -
    (steady ? (0.33 - lift * 0.208) * reach : 0.075 + 0.045 * attack) -
    0.39 * slip -
    0.49 * spent -
    0.06 * Math.abs(Math.sin(step)) +
    tension * 0.5;
  const lean =
    0.07 +
    (steady
      ? (0.48 - 0.29 * lift) * reach * (1 - handOff)
      : 0.24 * reach + 0.13 * attack) +
    slip * 0.57 +
    spent * 0.55 -
    (steady ? 0 : 0.21 * progress);
  const side = (sign: number) => {
    const swing = sign * Math.sin(step);
    const striking =
      sign === (hits.filter((h) => h < t - 0.33).length % 2 ? 1 : -1);
    const targetY = steady
      ? 0.63 + lift * 0.64
      : 1.19 + sign * 0.1 + 0.05 * attack;
    const grip = new Vector3(
      sign * 0.14,
      targetY,
      steady ? 0.56 : striking ? 0.33 + 0.22 * attack : 0.29,
    );
    const hang = new Vector3(
      sign * 0.18,
      hipY - 0.055,
      0.13 - 0.23 * swing + 0.42 * spent,
    );
    return {
      hand: hang.clone().lerp(grip, reach * (1 - handOff)),
      ankle: new Vector3(
        sign * 0.125,
        0.063 + 0.14 * Math.max(0, swing),
        sign * 0.16 * Math.cos(step) - 0.22 * spent,
      ),
      elbowPole: new Vector3(sign * 0.68, -1, -0.27),
    };
  };
  const pose: Pose = {
    hip: new Vector3(0, hipY, 0),
    lean,
    left: side(1),
    right: side(-1),
    headYaw: -0.4 - 0.64 * ease(t, 25, 26),
    headPitch: spent * 0.38 - 0.13 * lift,
    blink: Math.pow(Math.max(0, Math.cos(2.3 * t + 1)), 130),
    browAngle: steady ? 0.13 : 0.28,
  };
  return {
    pose,
    travel,
    lift,
    spent,
    progress,
    attack,
    wall: -2.32 + 1.14 * ease(t, -1, 22.3),
  };
}

// Each rail keeps its full dimensions. Turn it lengthwise behind the runner
// before the upper rails fall, so adjacent layers never pass through each other.
export function gatePanel(i: number, t: number, steady: boolean, lift: number) {
  const y0 = 0.154 + i * 0.304 + lift;
  const age = t - breach;
  if (steady || age <= 0) return { x: 0.565, y: y0, z: 0, yaw: 0 };
  const turn = ease(age, 0, 0.37);
  const yaw = turn * Math.PI / 2;
  const rear = 0.44 * turn;
  const upper = i >= 4;
  const flight = ease(age, 0, upper ? 0.54 : 0.48);
  const x = 0.565 + 0.58 * Math.sin(yaw) + (upper ? 1.34 : 0.16) * flight;
  const floor = 0.148 + (i % 4) * 0.296;
  const fall = Math.max(0, age - (upper ? 0.43 : 0));
  return { x, y: Math.max(floor, y0 - 4.905 * fall ** 2), z: -rear, yaw };
}
