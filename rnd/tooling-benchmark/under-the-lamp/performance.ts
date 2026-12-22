import dialogue from "./dialogue.json";

export const fps = 60;
export const frames = 104 * fps;

const ramp = (x: number) => {
  const a = Math.min(1, Math.max(0, x));
  return a * a * (3 - 2 * a);
};

function hold(t: number, start: number, end: number, ease = 0.7) {
  return ramp((t - start) / ease) * ramp((end - t) / ease);
}

export const captions = dialogue.flatMap((line, i) =>
  line.pages.map((page, j) => {
    const next = line.pages[j + 1];
    const until = next
      ? line.at + Number(line.words[next.first][1])
      : Math.min(dialogue[i + 1]?.at ?? 104, line.at + line.dur + 0.32);
    let offset = page.first;
    return {
      at: j ? line.at + Number(line.words[page.first][1]) : line.at,
      until,
      size: page.size,
      rows: page.lines.map(count =>
        line.words.slice(offset, offset += count).map(([word, start, end]) => ({
          word: String(word), from: line.at + Number(start), to: line.at + Number(end),
        }))
      ),
    };
  })
);

export function pose(frame: number, left: boolean, envelope: number) {
  const t = frame / fps;
  const page = captions.find(p => t >= p.at && t < p.until);
  const word = page?.rows.flat().find(w => w.from <= t && t < w.to);
  const live = dialogue.find(c => t >= c.at && t < c.at + c.dur);
  const speaking = word && live?.speaker === (left ? "A" : "B");
  const open = speaking ? Math.min(1, Math.max(0, envelope)) : 0;
  const round = speaking && /[ou]/i.test(word.word) ? 1 : 0;
  // Keep expressive beats relative to the line that prompted them.
  const motionTime = (seconds: number) => {
    const anchors = [0.04, 3, 4.85, 6.18, 7.48, 10.53, 13.09, 15.62, 17.45, 21.05, 24.18, 27.12, 30.14, 34.65, 36.72, 38.6, 42.75, 45, 49, 51.68, 55, 58.26, 61.15, 63, 77.36, 79.72, 82.85, 84.66, 88.84, 90.45, 94.46, 99.97, 104];
    const i = Math.max(0, dialogue.filter(line => line.at <= seconds).length - 1);
    const fraction = (seconds - dialogue[i].at) / ((dialogue[i+1]?.at ?? 104) - dialogue[i].at);
    return anchors[i] + fraction * (anchors[i+1] - anchors[i]);
  };
  const beat = motionTime(t);
  const phase = left ? 0 : 1.7;
  const breath = Math.sin(1.49 * t + phase + 0.22 * Math.sin(0.6 * t));
  const blink = (left
    ? [2.87, 6.96, 11.6, 15.8, 21.3, 23.9, 29.8, 35.7, 41, 44.9, 49, 55, 60, 64.8, 69, 71, 77, 82, 86, 91, 94, 99.5, 103.6]
    : [1.2, 5.4, 9.8, 14, 19.2, 25, 29, 33.9, 38.2, 45, 51, 54.9, 60.6, 64, 69.8, 74, 80, 84, 90, 93.4, 98.6, 102.7]
  ).reduce((n, b) => Math.max(n, hold(t, b - 0.085, b + 0.14, 0.1)), 0);
  const shame = hold(beat, 23.6, 27.3) + hold(beat, 29, 37.9, 1.25) +
    hold(beat, 47.9, 54, 1.5) + hold(beat, 67, 77, 2) + hold(beat, 92.3, 100.6, 1.4);
  const nod = hold(beat, 10.1, 11.2, 0.55) + hold(beat, 34, 35.4) + hold(beat, 55.5, 56.6) +
    hold(beat, 89.86, 91) + hold(beat, 99.8, 101.6, 0.9);
  const relief = ramp((beat - 99.4) / 3.1);
  const down = left ? shame : 0.38 * nod;
  const reach = left
    ? hold(beat, -1, 4) + hold(beat, 7.3, 10.8) + 0.6 * hold(beat, 17.4, 21.3) +
      0.72 * hold(beat, 42.5, 45.5) + 0.52 * hold(beat, 77, 80.2) + 0.26 * relief
    : 0.55 * hold(beat, 62.9, 67) + 0.65 * hold(beat, 79, 82.9) + 0.43 * relief;
  const tear = left ? [dialogue[12].at + 0.85, dialogue[30].at + 0.57].find(s => t >= s && t < s + 3.7) : undefined;
  return {
    open, round, breath, blink, down, reach, relief,
    tilt: (left ? -4 : 3) + breath + down * 12 + (speaking ? 1.2 * Math.sin(5 * t) : 0),
    lean: 4 + (left ? 9 * shame : 7 * hold(beat, 93, 103, 2)) + 6 * reach,
    drop: tear === undefined ? 0 : ramp((t - tear) / 3.7),
    glance: 1.6 * Math.sin(t * 0.84 + phase) - 6 * down,
  };
}
