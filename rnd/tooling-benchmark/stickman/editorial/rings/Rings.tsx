import React from 'react';
import { Room } from '../honest/Set';
import { Figure } from './Actor';
import { dialogue, state } from '../lamp/timeline';
import script from './script.json';
import sync from './sync.json';

const turns = dialogue(script, sync.starts);
export function Lamp({ frame: f }: { frame: number }) {
  const tear = Math.min(1, Math.max(0, (f - 2118) / 104));
  const { t, page, word, left, right } = state(f, turns, sync.mouth);
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={1080} height={1920} viewBox="0 0 1080 1920">
      <Room /><rect width="1080" height="1920" fill="#060c1d" opacity=".28" />
      <Figure f={f} left open={left} tear={tear} />
      <Figure f={f} left={false} open={right} tear={0} />
      <g fontFamily="DejaVu Sans, sans-serif" fontWeight="bold" fontSize="51" textAnchor="middle">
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
              <tspan key={i} fill={i === word ? '#fff' : '#99979e'}>
                {(j ? ' ' : '') + t.words[i]}
              </tspan>
            ))}
          </text>
        ))}
      </g>
    </svg>
  );
}
