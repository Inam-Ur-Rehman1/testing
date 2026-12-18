// Node 24. Generate mono PCM directly so the handoff needs no asset download.
import {writeFileSync} from 'node:fs';
import {duration, excerpts, sounds} from './applause.ts';

const rate = 48000;
const perFrame = rate / 60;
const sample = process.argv.includes('--sample');
const count = perFrame * (sample ? 300 : duration);
const wav = Buffer.alloc(44 + 2 * count);
wav.write('RIFF');
wav.writeUInt32LE(wav.length - 8, 4);
wav.write('WAVEfmt ', 8);
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20);
wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(rate, 24);
wav.writeUInt32LE(rate * 2, 28);
wav.writeUInt16LE(2, 32);
wav.writeUInt16LE(16, 34);
wav.write('data', 36);
wav.writeUInt32LE(2 * count, 40);

let seed = 95;
for (const [frame, kind] of sounds) {
  const cut = excerpts.findIndex(start => frame >= start && frame < start + 60);
  if (sample && cut === -1) continue;
  const start = sample ? cut * 60 + frame - excerpts[cut] : frame;
  const length = Math.min(24, sample ? 60 - start % 60 : duration - start) * perFrame;
  for (let i = 0; i < length; i++) {
    const t = i / rate;
    const tone = hz => Math.sin(2*Math.PI*hz*t);
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const noise = seed / 2147483648 - 1;
    const note = {
      paper: noise * Math.sin(23*t)**2 * Math.exp(-12*t),
      pop: tone(440-620*t) * Math.exp(-17*t),
      ping: (tone(990)+.35*tone(1485)) * Math.exp(-10*t),
      drop: (tone(139)+.55*tone(758)+noise*.5)*Math.exp(-17*t),
      click: (noise+tone(610))*Math.exp(-67*t) + tone(160)*Math.exp(-25*t),
    }[kind];
    const fade = Math.min(1,i/48,(length-i)/300);
    const offset = 44 + 2*(start*perFrame+i);
    wav.writeInt16LE(Math.round(7800 * fade * note)+wav.readInt16LE(offset),offset);
  }
}
writeFileSync(process.argv[2], wav);
