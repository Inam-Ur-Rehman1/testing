import { writeStem } from '../pcm.mjs';
import { cues, cuts } from './timeline.ts';
let seed = 521,
  low = 0;
function office(kind, t, p) {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  const noise = seed / 2147483648 - 1;
  low += 0.14 * (noise - low);
  const wave = (hz) => Math.sin(2 * Math.PI * t * hz);
  const bell = (hz) => 0.32 * (wave(hz) + 0.42 * wave(2.03 * hz) + 0.2 * wave(3.1 * hz));
  const swell = Math.sin(Math.PI * p);
  switch (kind) {
    case 'tap':
      return (0.28 * noise + 0.25 * wave(380)) * Math.exp(-100 * t);
    case 'coin':
      return bell(1740) * Math.exp(-16 * t);
    case 'air':
      return 0.68 * low * swell;
    case 'bag':
    case 'catch':
      return (low + 0.48 * wave(134 - 270 * t)) * Math.exp(-29 * t);
    case 'drawer':
      return 0.54 * low * swell + 0.46 * wave(99) * Math.exp(-59 * Math.abs(t - 0.1));
    case 'rain':
      return (0.08 * noise + 0.29 * low) * swell;
    case 'clap':
      return (0.72 * noise + low) * Math.exp(-36 * t);
    case 'key':
      return (bell(2100) + bell(2650)) * Math.exp(-12 * t);
    case 'gold':
      return bell(990) * Math.exp(-8 * t);
    case 'lift':
      return (low + 0.14 * wave(230)) * Math.exp(-13 * t);
    case 'dust':
      return (0.47 * low + 0.06 * noise) * swell;
    case 'memory':
      return 0.48 * (bell(330) + bell(494) + bell(587)) * Math.exp(-1.7 * t) * Math.min(1, t * 14);
    default:
      throw Error(kind);
  }
}
writeStem(process.argv[2], 1200, cues, office, process.argv.includes('--sample') ? cuts : undefined);
