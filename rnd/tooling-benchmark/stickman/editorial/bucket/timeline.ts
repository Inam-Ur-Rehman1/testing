export const seals = [292, 390, 488];
export const pours = [210, 320, 430];
export const holes = [-75, 0, 75];
export const cuts = [540, 600, 900, 960, 1140];
export const sampleFrame = (f: number) => cuts[Math.floor(f / 60)] + f % 60;

export const cues = [
  [0, 'drain', 49], [50, 'splash', 25], [120, 'drain', 58],
  ...pours.map(f => [f, 'glug', 60] as const),
  ...seals.map(f => [f, 'seal', 16] as const),
  [570, 'pour', 320], [716, 'chime', 47], [900, 'chime', 30], [930, 'bloom', 118],
] as const;

const ramp = (f: number, start: number, length: number) =>
  Math.min(1, Math.max(0, (f-start)/length));

export function state(f: number, repair: boolean) {
  if (!Number.isInteger(f) || f < 0 || f >= 1200) throw RangeError('Frame outside short');
  const patched = repair ? seals.filter(t => t <= f).length : 0;
  const tilt = (repair ? [570] : pours).reduce((v, t) =>
    v + ramp(f,t-20,20) - ramp(f,t+(repair ? 315 : 49),15), 0);
  // The jug tips in anticipation. Water starts with the first audible sample.
  let input = 0;
  for (const [start, kind, length] of cues) {
    if (kind !== (repair ? 'pour' : 'glug')) continue;
    const elapsed = f - start;
    if (elapsed >= 0 && elapsed < length) {
      input = Math.min(1, .5 + elapsed / 8, (length - elapsed) / 5);
    }
  }
  const level = repair ? 12 + 88*ramp(f,570,330)
    : 12 - 7*ramp(f,210,610) + 10*input;
  return {patched, tilt, input, level: Math.round(level), full: level === 100};
}
