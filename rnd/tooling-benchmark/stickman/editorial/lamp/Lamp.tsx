import { sip } from "./sips";
import React from 'react';
import { Room, Desk } from './Room';
import { Figure } from './Figure';
import { lockedDialogue, state } from './timeline';
import script from './locked.json';
import sync from './sync.json';

const turns = lockedDialogue(script, sync.starts);
export function Lamp({ frame: f }: { frame: number }) {
  const { t, page, word, tear, left, right } = state(f, turns, sync.mouth);
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <Room />
      <Desk />
      <Figure f={f} left open={left} tear={tear} />
      <Figure f={f} left={false} drink={sip(f, 'Lamp', t.who)} open={right} tear={0} />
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
              <tspan key={i} fill={i <= word ? '#fff' : '#87858c'}>
                {(j ? ' ' : '') + t.words[i]}
              </tspan>
            ))}
          </text>
        ))}
      </g>
    </svg>
  );
}
