import windows from './sips.json';
import { ramp } from './timeline';

// Each lift and return fits inside the other actor's recorded phrase.
const ease = (x: number) => x*x*(3-2*x);
export function sip(f: number, story: keyof typeof windows, speaker: string) {
  if (speaker !== 'A') return 0;
  return Math.max(...windows[story].map(start => {
    const t = f - Math.round(start*60);
    return ease(ramp(t,0,47)) - ease(ramp(t,73,125));
  }));
}
