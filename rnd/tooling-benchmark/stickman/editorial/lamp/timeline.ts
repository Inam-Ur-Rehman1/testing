export const frames = 104 * 60;
export const sampleStart = 30 * 60;
export const ramp = (n: number, a: number, b: number) => Math.min(1, Math.max(0, (n - a) / (b - a)));

export function dialogue(script: (string | number)[][], starts: number[][]) {
  return script.map(([start, end, who, line], i) => {
    let index = 0;
    const pages = String(line)
      .split('\n\n')
      .map((page) => {
        const first = index;
        const lines = page.split('\n').map((row) => row.split(' ').map(() => index++));
        return { first, lines };
      });
    return {
      start: Number(start) * 60,
      end: Number(end) * 60,
      who: String(who),
      words: String(line).split(/\s+/),
      starts: starts[i],
      pages,
    };
  });
}

export function state(f: number, turns: ReturnType<typeof dialogue>, mouth: number[], tearFrames = [1860, 5700]) {
  if (!Number.isInteger(f) || f < 0 || f >= mouth.length) throw RangeError('Dialogue frame');
  const t = turns.find((x) => f >= x.start && f < x.end)!;
  const word = t.starts.reduce((k, v, i) => (v <= f ? i : k), -1);
  const page = t.pages.filter((g) => g.first <= Math.max(0, word)).pop()!;
  const tearStart = tearFrames.reduce((last, cue) => cue <= f ? cue : last, -Infinity);
  const tear = ramp(f, tearStart, tearStart + 129);
  const open = mouth[f] / 15;
  return { t, word, page, tear, left: t.who === 'A' ? open : 0, right: t.who === 'B' ? open : 0 };
}
