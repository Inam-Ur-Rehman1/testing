export const duration = 1200;
export const beats = [
  [0, 'Same goal.'],
  [90, 'One posts it.'],
  [180, 'The likes roll in.'],
  [300, 'One starts.'],
  [420, 'The likes stop.'],
  [510, 'So does he.'],
  [600, 'One floor.'],
  [720, 'Then two.'],
  [840, 'Then three.'],
  [960, 'Build first.'],
  [1060, 'Share the result.'],
] as const;

export const sounds = [
  [12, 'paper'], [72, 'pop'], [180, 'ping'], [208, 'ping'], [236, 'ping'],
  [264, 'ping'], [330, 'click'], [372, 'click'], [420, 'pop'], [485, 'drop'],
  [600, 'paper'], [648, 'click'], [720, 'paper'], [768, 'click'],
  [840, 'paper'], [888, 'click'], [960, 'click'], [1060, 'ping'],
] as const;

export function storyboard(f: number) {
  if (!Number.isInteger(f) || f < 0 || f >= duration) throw RangeError('Invalid frame');
  const [start, caption] = beats.filter(([t]) => t <= f).slice(-1)[0];
  const floors = [648, 768, 888].filter(t => t <= f).length;
  return {
    caption, start, floors,
    day: f < 420 ? 1 : f < 600 ? 3 : f < 720 ? 7 : f < 840 ? 30 : f < 960 ? 60 : 90,
    likes: [180, 208, 236, 264].filter(t => t <= f).length,
  };
}

// Five one-second excerpts, played at the original speed.
export const excerpts = [36, 172, 435, 732, 1026];
export function sampleFrame(frame: number) {
  return excerpts[Math.floor(frame / 60)] + frame % 60;
}
