import {seconds} from "./timeline.json";
import dialogue from "./dialogue.json";

export const fps = 60;
export const frames = seconds * fps;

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
      : Math.min(dialogue[i + 1]?.at ?? seconds, line.at + line.dur + 0.32);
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
  const phase = left ? 0 : 2;
  const breath = Math.sin(1.9*t+phase);
  const blink = Math.pow(Math.max(0, Math.cos(1.42*t+phase)), 160);
  const beat = (i:number) => dialogue[i-1].at;
  const down = left ? hold(t,beat(2),beat(4)) + hold(t,beat(8),beat(10)) +
    hold(t,beat(13),beat(16)) : .66*hold(t,beat(13),frames/fps);
  const reach = left ? .7*hold(t,-1,beat(2)) + hold(t,beat(6),beat(7)) +
    .85*hold(t,beat(13),beat(14)) : .54*hold(t,beat(4),beat(5));
  const tear = beat(15);
  return {
    open, round, breath, blink, down, reach, relief:0,
    tilt: (left ? -4 : 3) + breath + down * 12 + (speaking ? 1.2 * Math.sin(5 * t) : 0),
    lean: 4 + 9*down + 6*reach,
    drop: left && t>=tear && t<tear+3.7 ? ramp((t-tear)/3.7) : 0,
    glance: 1.6*Math.sin(t*.84+phase)-6*down,
  };
}
