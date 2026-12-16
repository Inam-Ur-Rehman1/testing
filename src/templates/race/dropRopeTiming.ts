export const DROP_ROPE_FPS = 60;
export const DROP_ROPE_FRAMES = 3360;
export const OPEN_HANDS = 40;
export const SETTLE = 40.7;
export const CLIMB_START = 45.2;
export const CLIMB_END = 53;
export const YANKS = [0.22, 5.08, 8.3, 11.8, 15.62, 20.9, 24.1, 28.7, 32.0, 36.85, 38.8] as const;

export const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
export const mix = (a: number, b: number, u: number) => a + (b - a) * u;
export function ramp(t: number, start: number, end: number) {
  const u = clamp01((t - start) / (end - start));
  return u * u * (3 - 2 * u);
}

export function pull(t: number) {
  return YANKS.reduce((peak, at) =>
    Math.max(peak, ramp(t, at - 0.17, at) * (1 - ramp(t, at, at + 0.48))), 0);
}

export function footfallTimes() {
  return Array.from({ length: 6 }, (_, i) => CLIMB_START + (CLIMB_END - CLIMB_START) * (i + 0.93) / 6);
}
