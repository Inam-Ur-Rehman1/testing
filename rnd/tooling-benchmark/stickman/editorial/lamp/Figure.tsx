import React from 'react';
import { ramp } from './timeline';

export function Figure({ f, left, open, tear, emotion, phone = 0, smile = 0 }: { f: number; left: boolean; open: number; tear: number; emotion?: number; phone?: number; smile?: number }) {
  const id = left ? 'ash' : 'onyx';
  const breath = Math.sin(f * 0.032 + (left ? 0 : 1.7));
  const blink = Math.min(1, Math.abs(((f + (left ? 76 : 205)) % (left ? 246 : 288)) - 10) / 6);
  const vulnerable = emotion ?? (left
    ? ramp(f, 1730, 1860) - ramp(f, 2020, 2120) + ramp(f, 5500, 5710) - ramp(f, 6000, 6210)
    : 0);
  const gesture = left ? 0.42 + 0.18 * Math.sin(f * 0.019) + open * 0.2 - vulnerable * 0.41 : 0;
  const tilt = left ? 5 + 7 * vulnerable + breath : 2 * Math.sin(0.025 * f);
  const ink = left ? '#15151a' : '#050507',
    body = `url(#${id})`;
  const handX = 111 + 53 * gesture,
    handY = 198 - 152 * gesture;
  const backHand = -90 - 32 * phone;
  const height = 274 - 143 * phone;
  return (
    <g
      transform={`translate(${left ? 290 : 690} 686) scale(${left ? 1 : -1} 1)`}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <radialGradient id={id} cx=".28" cy=".78" r=".86">
          <stop stopColor={left ? '#282933' : '#020204'} />
          <stop offset=".76" stopColor={left ? '#55565c' : '#080809'} />
          <stop offset=".96" stopColor={left ? '#908578' : '#322922'} />
          <stop offset="1" stopColor="#e2b777" />
        </radialGradient>
      </defs>
      <g stroke={ink} strokeWidth="28" fill="none">
        <path d="M0 249Q-63 318 -62 422H-33M0 249Q52 322 55 422H88" />
        <path d={`M0 ${99 + breath * 3}Q${-69 - 23 * phone} ${134 + 121 * phone} ${backHand} ${height}`} />
        <path d={`M0 ${106 + breath * 3}Q64 ${230 - gesture * 50} ${handX} ${handY + 76}`} />
      </g>
      <g stroke={left ? '#494951' : '#0b0a0a'} strokeWidth="17" fill="none">
        <path d="M0 249Q-63 318 -62 422H-33M0 249Q52 322 55 422H88" />
        <path d={`M0 ${99 + breath * 3}Q${-69 - 23 * phone} ${134 + 121 * phone} ${backHand} ${height}`} />
        <path d={`M0 ${106 + breath * 3}Q64 ${230 - gesture * 50} ${handX} ${handY + 76}`} />
      </g>
      <ellipse cx={backHand - 2} cy={height + 8} rx="15" ry="24" fill={ink} />
      {phone > 0 && (
        <g transform={`translate(${backHand} ${height}) rotate(${-12 + 22 * phone}) scale(${Math.min(1, phone * 5)})`}>
          <rect x="-24" y="-71" width="48" height="82" rx="9" fill="#141923" stroke="#afa791" strokeWidth="3" />
          <rect x="-18" y="-63" width="36" height="56" rx="4" fill="#264250" />
          {[0, 1, 2].map(i => (
            <rect key={i} x="-14" y={-57 + i * 15} width={i === 2 ? 20 : 28} height="8" rx="4" fill="#abedfa" />
          ))}
          <ellipse cx="18" cy="-6" rx="9" ry="17" fill="#494951" />
        </g>
      )}
      <g transform={`translate(${handX} ${handY + 76}) rotate(${left ? 21 - gesture * 68 : 95})`}>
        <path
          d="M-10 -10 Q-17 -39 -5 -35L9 -15Q46 -24 41 -9Q29 16 2 15L-11 12Z"
          fill={body}
          stroke={ink}
          strokeWidth="4"
        />
      </g>
      <path
        d={`M-16 85Q${-28 - vulnerable * 13} 165 -19 253Q0 271 18 253L17 88Z`}
        fill={body}
        stroke={ink}
        strokeWidth="5"
      />
      <g transform={`translate(${left ? 12 : 0} ${breath * 4 + vulnerable * 13}) rotate(${tilt})`}>
        <circle r="120" fill={body} stroke={ink} strokeWidth="4" />
        <path d="M-67 -98Q41 -160 107 -50" stroke="#fbe0ae" opacity=".74" strokeWidth="3" fill="none" />
        {[-16, 69].map((x, i) => (
          <g key={x} transform={`translate(${x} 2) scale(${i ? 0.83 : 1} ${0.045 + 0.955 * blink})`}>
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
              cx={12 - 8 * vulnerable}
              cy={left ? 3 + vulnerable * 17 : 11}
              rx="16"
              ry={left ? 24 : 16}
              fill="#121015"
            />
            <circle cx={17 - 8 * vulnerable} cy={left ? -6 + vulnerable * 17 : 6} r="5" fill="white" />
            <path
              d={left ? (i ? 'M-25 -61Q-12 -61 22 -48' : 'M-34 -49Q-9 -48 26 -66') : 'M-29 -23Q0 -27 26 -18'}
              stroke={left ? '#211f24' : '#62564a'}
              strokeWidth="6"
              fill="none"
            />
          </g>
        ))}
        <path
          d={`M7 71Q30 ${left ? 57 + smile * 29 : 77} 56 68Q29 ${(left ? 57 + smile * 29 : 77) + open * 54} 7 71Z`}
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
