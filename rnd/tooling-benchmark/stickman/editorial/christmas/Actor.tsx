import React from 'react';
import { ramp } from '../lamp/timeline';

export function Figure({ f, left, open, tear }: { f: number; left: boolean; open: number; tear: number }) {
  const id = left ? 'ash' : 'onyx';
  const breath = Math.sin(f * 0.032 + (left ? 0 : 1.7));
  const blink = Math.min(1, Math.abs(((f + (left ? 76 : 205)) % (left ? 246 : 288)) - 10) / 6);
  const ease = (a:number,b:number) => {
    const u = ramp(f,a*60,b*60);
    return u*u*(3-2*u);
  };
  const beat = (a:number,b:number,c:number,d:number) => ease(a,b)-ease(c,d);
  const vulnerable = left ? beat(5,7,10,12)*.7 + beat(54,58,62,67) + beat(89,91,93,96)*.6 : 0;
  const guard = beat(17,19,23,26) + beat(49,52,56,58)*.7 + beat(77,79,83,86)*.5;
  const trust = ease(94,98);
  const nod = beat(21,22,22.2,23) + beat(60,61,61.2,62.5) + beat(99,100,100.4,101);
  const chuckle = beat(97,98,101,102) * Math.sin(f*.31);
  const gesture = left
    ? .53 + .24*beat(0,1.5,4,6) + .18*beat(41,43,47,49) + breath*.035 - guard*.36 - vulnerable*.29 + trust*.19
    : .04 + .29*beat(27,29,35,37) + .22*beat(66,68,74,76) + .39*ease(86,89);
  const tilt = left ? 3 + 9*vulnerable + guard*6 + breath - trust*6 + chuckle*1.6 : 2*breath+nod*9;
  const gaze = left ? guard*25 : 0;
  const ink = left ? '#15151a' : '#050507',
    body = `url(#${id})`;
  const handX = 76 + 85 * gesture - (left ? 43*guard : 0),
    handY = 193 - 177 * gesture - (left ? 73*guard : 0);
  return (
    <g
      transform={`translate(${left ? 290 : 690} 686) scale(${left ? 1 : -1} 1)`}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <radialGradient id={id} cx=".28" cy=".78" r=".86">
          <stop stopColor={left ? '#20232d' : '#020204'} />
          <stop offset=".76" stopColor={left ? '#485468' : '#080809'} />
          <stop offset=".96" stopColor={left ? '#908578' : '#322922'} />
          <stop offset="1" stopColor="#e2b777" />
        </radialGradient>
      </defs>
      <g stroke={ink} strokeWidth="28" fill="none">
        <path d="M0 249Q-63 318 -62 422H-33M0 249Q52 322 55 422H88" />
        <path d={`M0 ${99 + breath * 3}Q-69 134 -90 274`} />
        <path d={`M0 ${106 + breath * 3}Q64 ${230 - gesture * 50} ${handX} ${handY + 76}`} />
      </g>
      <g stroke={left ? '#494951' : '#0b0a0a'} strokeWidth="17" fill="none">
        <path d="M0 249Q-63 318 -62 422H-33M0 249Q52 322 55 422H88" />
        <path d={`M0 ${99 + breath * 3}Q-69 134 -90 274`} />
        <path d={`M0 ${106 + breath * 3}Q64 ${230 - gesture * 50} ${handX} ${handY + 76}`} />
      </g>
      <ellipse cx="-92" cy="282" rx="15" ry="24" fill={ink} />
      <g transform={`translate(${handX} ${handY + 76}) rotate(${left ? 24 - gesture * 65 - guard*67 : 95-gesture*160})`}>
        <path
          d="M-10 -10 Q-17 -39 -5 -35L9 -15Q46 -24 41 -9Q29 16 2 15L-11 12Z"
          fill={body}
          stroke={ink}
          strokeWidth="4"
        />
      </g>
      <path
        d={`M-16 85Q${-28 - vulnerable * 13 + chuckle * 2} 165 -19 253Q0 271 18 253L17 88Z`}
        fill={body}
        stroke={ink}
        strokeWidth="5"
      />
      <g transform={`translate(${left ? 12 : 0} ${breath * 4 + vulnerable * 13 + chuckle * 2}) rotate(${tilt})`}>
        <circle r="120" fill={body} stroke={ink} strokeWidth="4" />
        <path d="M-67 -98Q41 -160 107 -50" stroke="#fbe0ae" opacity=".74" strokeWidth="3" fill="none" />
        {[-16, 69].map((x, i) => (
          <g key={x} transform={`translate(${x} 2) scale(${i ? 0.83 : 1} ${0.045 + 0.955 * (left && tear > 0 && tear < 1 ? 1 : blink)})`}>
            <path
              d={
                left
                  ? 'M-36 0C-36 -63 36 -63 36 0C36 62 -36 62 -36 0'
                  : 'M-36 -5L36 -5Q31 36 0 36Q-33 36 -36 -5'
              }
              fill="#f7f3e9"
              stroke="#0b0b0d"
              strokeWidth="4"
            />
            <ellipse
              cx={12 - 8 * vulnerable - gaze}
              cy={left ? 3 + vulnerable * 17 : 11}
              rx="16"
              ry={left ? 24 : 16}
              fill="#121015"
            />
            <circle cx={17 - 8 * vulnerable - gaze} cy={left ? -6 + vulnerable * 17 : 6} r="5" fill="white" />
            <path
              d={left ? (i ? 'M-25 -61Q-12 -61 22 -48' : 'M-34 -49Q-9 -48 26 -66') : 'M-29 -23Q0 -27 26 -18'}
              stroke={left ? '#211f24' : '#62564a'}
              strokeWidth="6"
              fill="none"
            />
          </g>
        ))}
        <path
          d={`M7 71Q30 ${left ? 57 + 30*trust : 68 + 15*trust} 56 68Q29 ${(left ? 57 + 30*trust : 68 + 15*trust) + open * 54} 7 71Z`}
          fill="#130e13"
          stroke={left ? '#161318' : '#b6a18b'}
          strokeWidth={left ? 5 : 3}
        />
        {left && tear > 0 && tear < 1 && (
          <g
            transform={`translate(${-32 - 14 * tear} ${43 + 68 * tear * tear}) scale(${Math.min(1, tear * 7, (1 - tear) * 9)})`}
          >
            <path d="M0 -15Q-19 10 0 12Q18 10 0 -15" fill="#96dcfc" stroke="#d8f6ff" strokeWidth="2" />
            <circle cx="-3" cy="3" r="3" fill="white" />
          </g>
        )}
      </g>
    </g>
  );
}
