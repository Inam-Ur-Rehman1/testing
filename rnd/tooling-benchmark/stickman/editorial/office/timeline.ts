export const cuts = [552, 612, 672, 1008, 1068];
export const sampleFrame = (f: number) => cuts[Math.floor(f / 60)] + (f % 60);
export const ramp = (f: number, start: number, len: number) => Math.min(1, Math.max(0, (f - start) / len));
export const ease = (f: number, start: number, len: number) => {
  const t = ramp(f, start, len);
  return t * t * (3 - 2 * t);
};
export const coinLandings = [258, 270];
export const claps = [744, 756, 921, 933];
export function stage(f: number) {
  if (!Number.isInteger(f) || f < 0 || f >= 1200) throw RangeError('Office frame');
  if (f < 96 || (f >= 408 && f < 474)) return 'belt';
  if (f < 204 || (f >= 474 && f < 552) || (f >= 732 && f < 840)) return 'upper';
  if (f >= 1110) return 'tears';
  if (f >= 1008) return 'portrait';
  return 'desk';
}
export const typing = (f: number) => (f < 96 ? 10 : f >= 366 && f < 474 ? 5 : f >= 552 && f < 732 ? 6 : 0);
export const cues = [
  ...Array.from({ length: 732 }, (_, i) => i)
    .filter((i) => typing(i) && i % typing(i) === 0)
    .map((i) => [i, 'tap', 3] as const),
  ...coinLandings.map((i) => [i, 'coin', 17] as const),
  ...claps.map((i) => [i, 'clap', 7] as const),
  [124, 'air', 28],
  [154, 'catch', 8],
  [186, 'drawer', 13],
  [485, 'bag', 12],
  [493, 'air', 26],
  [520, 'catch', 7],
  [544, 'drawer', 8],
  [597, 'rain', 44],
  [641, 'air', 44],
  [792, 'key', 38],
  [902, 'gold', 32],
  [982, 'lift', 22],
  [1024, 'dust', 57],
  [1082, 'memory', 114],
] as const;
