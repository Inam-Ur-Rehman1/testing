// NO1dkOTUp8Y is 21.399 s. The adaptation keeps Discipline and Talent.
export const ESCALATOR_FRAMES = 1284;
export const ESCALATOR_FPS = 60;
export const STEP_COUNT = 18;
export const TREAD = 0.34;
export const RISE = 0.175;
export const HERO_ARRIVAL = 18;
export const TALENT_ARRIVAL = 20.12;

const course = [
  [0, 0], [3, 1.72], [6, 4.05], [9, 7.15], [12, 10.55], [15, 14.38], [HERO_ARRIVAL, STEP_COUNT],
];

export function progress(t: number) {
  for (let i = 1; i < course.length; i++) {
    const [end, to] = course[i];
    const [start, from] = course[i - 1];
    if (t < end) return from + (to - from) * Math.max(0, t - start) / (end - start);
  }
  return STEP_COUNT;
}

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export function ease(x: number) {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
}
export const beltProgress = (t: number) => Math.min(STEP_COUNT, t * STEP_COUNT / TALENT_ARRIVAL);
export const heightAt = (step: number) => Math.min(STEP_COUNT, Math.max(0, step)) * RISE;

export function contactTime(step: number) {
  let lower = 0;
  let upper = HERO_ARRIVAL;
  for (let i = 0; i < 30; i++) {
    const at = (lower + upper) / 2;
    if (progress(at) < step) lower = at;
    else upper = at;
  }
  return upper;
}
