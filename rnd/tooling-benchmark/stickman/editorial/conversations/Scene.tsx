import React from 'react';
import { Room } from '../lamp/Room';
import { Figure } from '../lamp/Figure';
import { state, ramp } from '../lamp/timeline';
import { stories } from './stories';
import { Keepsake } from './Keepsake';

export function Scene({ frame: f, story }: { frame: number; story: keyof typeof stories }) {
  const { turns, mouth, tears } = stories[story];
  const { t, page, word, tear, left, right } = state(f, turns, mouth, tears);
  const phone = story === 'Sorry' ? ramp(f, 79*60, 81*60) - ramp(f, 108*60, 109*60) : 0;
  const emotion = Math.max(...tears.map(cue =>
    ramp(f, cue-84, cue-10) - ramp(f, cue+150, cue+247)
  ));
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <Room />
      {story !== 'Sorry' && <Keepsake sheets={story === 'Sheets'} />}
      <Figure f={f} left phone={phone} smile={story === 'Chair' ? ramp(f, 94*60, 97*60) : 0} emotion={emotion} open={left} tear={tear} />
      <Figure f={f} left={false} open={right} tear={0} />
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
              <tspan key={i} fill={i === Math.max(0, word) ? (story === 'Sorry' ? '#ffda93' : '#fff') : '#aba8af'}>
                {(j ? ' ' : '') + t.words[i]}
              </tspan>
            ))}
          </text>
        ))}
      </g>
    </svg>
  );
}
