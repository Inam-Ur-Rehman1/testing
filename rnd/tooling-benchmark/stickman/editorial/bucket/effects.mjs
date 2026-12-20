import {writeStem} from '../pcm.mjs';
import {cues,cuts} from './timeline.ts';

let seed = 159;
let filtered = 0;
function water(kind,t,p) {
  seed = (1664525*seed+1013904223)>>>0;
  filtered += .23*(seed/2147483648-1-filtered);
  const tone = hz => Math.sin(2*Math.PI*hz*t);
  const bubble = t%.19;
  const glug = Math.sin(2*Math.PI*bubble*(167+620*bubble))*Math.exp(-21*bubble);
  switch(kind) {
    case 'seal': return (.8*tone(720-1120*t)+filtered)*Math.exp(-25*t);
    case 'splash': return filtered*1.8*Math.exp(-6*t);
    case 'glug': return .65*glug+.59*filtered;
    case 'drain': return .24*glug+.33*filtered;
    case 'pour': return .28*filtered+.17*glug+.055*tone(270+160*p);
    case 'chime': return .36*(tone(880)+.45*tone(1320))*Math.exp(-5*t);
    case 'bloom': return .22*(tone(523)+tone(659)+tone(784)+tone(1046))*Math.exp(-2.7*t);
    default: throw Error(kind);
  }
}
writeStem(process.argv[2],1200,cues,water,process.argv.includes('--sample') ? cuts : undefined);
