export const expressions = ['calm', 'worried', 'panic', 'grit', 'shock', 'talk'] as const;
export type Mood = typeof expressions[number];
export const outfits = ['vest', 'navy', 'tan', 'jacket', 'hoodie', 'sweater'] as const;
export type Outfit = typeof outfits[number];

export function ease(frame: number, start: number, duration: number) {
  const t = Math.min(1, Math.max(0, (frame - start) / duration));
  return t * t * (3 - 2 * t);
}

// Local coordinates are relative to the midpoint between the eyes.
export function pose(frame: number, stressed: boolean) {
  const surprise = ease(frame, 43, 7) - ease(frame, 51, 17);
  const alarm = stressed ? ease(frame, 40, 9) - ease(frame, 205, 27) : 0;
  const sip = stressed ? 0 : ease(frame, 75, 38) - ease(frame, 134, 42);
  const slam = stressed ? ease(frame, 120, 7) - ease(frame, 134, 23) : 0;
  const blink = Math.max(0, 1 - Math.min(...[27, 101, 219].map(f => Math.abs(frame - f))) / 4);
  const mood: Mood = alarm < .2 ? 'calm' : frame < 66 ? 'shock' :
    frame < 113 ? 'panic' : frame < 153 ? 'grit' : 'worried';
  return {
    mood, sip, slam, alarm,
    y: 838 + Math.sin(frame * Math.PI / 60) * 5 - 27 * surprise + 27 * slam,
    tilt: (stressed ? -1 : 1) * (6 * surprise - 5 * sip + alarm * 4),
    gaze: (stressed ? -1 : 1) * (frame < 40 ? 0 : 11 - ease(frame, 66, 18) * 9 - ease(frame, 205, 27) * 2),
    eye: 1 - .94 * blink,
    handY: 269 - sip * 163 - alarm * 335 + slam * 356,
  };
}
