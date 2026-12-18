// Node 24. Generate mono PCM directly so the handoff needs no asset download.
import {writeFileSync} from 'node:fs';
const rate = 48000;
const perFrame = rate / 60;

export function writeStem(path, frames, cues, voice, cuts) {
  const samples = new Float32Array(frames*perFrame);
  for (const [start,kind,length] of cues) {
    const n = length*perFrame;
    for (let i=0;i<n;i++) {
      const edge = Math.min(1,i/120,(n-i)/600);
      samples[start*perFrame+i] += edge*voice(kind,i/rate,i/n);
    }
  }
  const count = cuts ? cuts.length*rate : samples.length;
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
  for (let i=0;i<count;i++) {
    const j = i%rate;
    const value = cuts ? samples[cuts[Math.floor(i/rate)]*perFrame+j]*Math.min(1,j/240,(rate-j)/240) : samples[i];
    wav.writeInt16LE(Math.round(30000*Math.tanh(value)),44+2*i);
  }
  writeFileSync(path,wav);
}
