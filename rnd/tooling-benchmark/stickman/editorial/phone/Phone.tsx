import { sip } from "../lamp/sips";
import React from 'react';
import { Room, Desk } from '../lamp/Room';
import { Figure } from '../lamp/Figure';
import { lockedDialogue, state, ramp } from '../lamp/timeline';
import script from './locked.json';
import sync from './sync.json';

const turns = lockedDialogue(script, sync.starts);
export function Phone({ frame: f }: { frame: number }) {
  const { t, page, word, tear, left, right } = state(f, turns, sync.mouth, [2100]);
  const hold = (a: number, b: number) => ramp(f, a, a + 32) - ramp(f, b, b + 32);
  const phone = 1 - ramp(f, 174, 214) + hold(1168, 1660);
  const emotion = hold(1980, 2280) + 0.65 * hold(3460, 3680);
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <Room />
      <Desk />
      <Figure f={f} left phone={phone} emotion={emotion} open={left} tear={tear} />
      <Figure f={f} left={false} drink={sip(f, 'Phone', t.who)} open={right} tear={0} />
      <g fontFamily="DejaVu Sans, sans-serif" fontWeight="bold" fontSize="53" textAnchor="middle">
        {page.lines.map((ids, row) => (
          <text
            key={row}
            x="490"
            y={1310 + row * 76 - (page.lines.length - 1) * 38}
            stroke="#0b0b10"
            strokeWidth="4"
            paintOrder="stroke"
          >
            {ids.map((i, j) => (
              <tspan key={i} fill={i === Math.max(0, word) ? '#fff' : '#aba8af'}>
                {(j ? ' ' : '') + t.words[i]}
              </tspan>
            ))}
          </text>
        ))}
      </g>
    </svg>
  );
}
