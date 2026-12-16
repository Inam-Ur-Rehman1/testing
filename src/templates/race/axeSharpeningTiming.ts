// Gemini verified the source on playback at 1 fps. The cuts below use its
// timestamped handoff. Native source coordinates weren't available.
export const AXE_FRAMES = 2473;
export const AXE_FPS = 60;

export const CUT = {
  departure: 5,
  close: 10,
  return: 11,
  piles: 16,
  struggle: 20,
  nightPiles: 24,
  question: 27,
  reply: 32,
  porch: 33.4,
  blade: 37,
  payoff: 37.55,
  split: 38.4,
} as const;

export type Lumberjack = "smart" | "hard";
export const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
export const ease = (value: number) => {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
};
export const ramp = (t: number, start: number, end: number) => ease((t - start) / (end - start));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const strikes = (start: number, gap: number, count: number) =>
  Array.from({ length: count }, (_, i) => start + i * gap);

const contact: Record<Lumberjack, number[]> = {
  smart: [...strikes(0.65, 0.92, 5), ...strikes(12.47, 0.86, 4), CUT.split],
  hard: [...strikes(0.84, 0.96, 10), 10.36, 10.92, ...strikes(11.61, 0.76, 6),
    ...strikes(20.33, 0.55, 7), ...strikes(37.96, 0.77, 4)],
};
export const honing = strikes(33.91, 0.57, 6);

export const axeContacts = (who: Lumberjack) => contact[who];
export function axeMotion(who: Lumberjack, t: number) {
  const impact = contact[who].find((hit) => t >= hit - 0.57 && t <= hit + 0.22);
  if (impact === undefined) return { raised: 0.24, recoil: 0, swing: 0 };
  const age = t - impact;
  return {
    raised: age < -0.16
      ? mix(0.24, 1, ramp(age, -0.57, -0.16))
      : age < 0 ? 1 - ramp(age, -0.16, 0) : 0.24 * ramp(age, 0, 0.22),
    recoil: age >= 0 ? 1 - ramp(age, 0, 0.22) : 0,
    swing: ramp(age, -0.57, -0.39) * (1 - ramp(age, 0.09, 0.22)),
  };
}

export function axeChips(who: Lumberjack, t: number) {
  const hit = contact[who].find((at) => t >= at && t < at + 0.29);
  return hit === undefined ? null : (t - hit) / 0.29;
}

export function smartWalk(t: number) {
  return ramp(t, 5.75, 7.35) * (1 - ramp(t, 11.14, 12.06));
}
