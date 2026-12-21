import React from 'react';
import { ramp } from './timeline';

export function Figure({ f, left, open, tear, emotion, phone = 0, drink = 0, smile = 0 }: { f: number; left: boolean; open: number; tear: number; emotion?: number; phone?: number; drink?: number; smile?: number }) {
  const id = left ? 'ash' : 'onyx';
  const breath = Math.sin(f * 0.032 + (left ? 0 : 1.7));
  const blink = Math.min(1, Math.abs(((f + (left ? 76 : 205)) % (left ? 246 : 288)) - 10) / 6);
  const vulnerable = emotion ?? (left
    ? ramp(f, 1730, 1860) - ramp(f, 2020, 2120) + ramp(f, 5500, 5710) - ramp(f, 6000, 6210)
    : 0);
  const tilt = left ? 5 + 7 * vulnerable + breath : 2 * Math.sin(0.025 * f);
  const ink = left ? '#15151a' : '#050507',
    body = `url(#${id})`;
  const reach = left ? 142 + 14*Math.sin(f*.022) : 152;
  const lift = left ? 24 + 33*open*(1-phone) + 16*Math.sin(f*.022) : 0;
  const headY = breath*3 + vulnerable*11;
  const mugX = reach - 89*drink;
  const mugY = 168 - (43-headY)*drink;
  const angle = -32 * ramp(drink,.65,1);
  const handX = left ? reach : mugX - 30 - 12*Math.cos(angle*Math.PI/180)-26*Math.sin(angle*Math.PI/180);
  const handY = left ? 148-lift : mugY+26*Math.cos(angle*Math.PI/180)-12*Math.sin(angle*Math.PI/180)-54;
  const elbowY = left ? 184-lift*.4 : 190-7*drink;
  const forearm = `M0 109 Q16 ${elbowY+5} 52 ${elbowY} L${handX} ${handY}`;
  const leg = 'M-24 245Q27 232 91 253L89 429H126M-24 249Q-1 272 48 275L23 447H56';
  const tone = left ? '#50525c' : '#0d0c11';
  return (
    <g transform={`translate(${left ? 245 : 735} 735) scale(${left ? .87 : -.87} .87)`} strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <radialGradient id={id} cx=".28" cy=".78" r=".86">
          <stop stopColor={left ? '#282933' : '#020204'} />
          <stop offset=".76" stopColor={left ? '#55565c' : '#080809'} />
          <stop offset=".96" stopColor={left ? '#908578' : '#322922'} />
          <stop offset="1" stopColor="#e2b777" />
        </radialGradient>
      </defs>
      <path d="M-119 450L-108 121Q-107 102 -92 102L-81 282H44L57 451" fill="none" stroke="#2b1816" strokeWidth="18"/>
      <path d="M-113 125L-100 226M-101 272H48" stroke="#794731" strokeWidth="24"/>
      <path d={leg} stroke={ink} strokeWidth="34" fill="none"/>
      <path d={leg} stroke={tone} strokeWidth="22" fill="none"/>
      <path d={`M-16 85Q${-28 - vulnerable * 13} 165 -39 249Q-20 268 0 247L17 88Z`} fill={body} stroke={ink} strokeWidth="5"/>
      <g transform={`translate(${left ? 12 : 0} ${headY}) rotate(${tilt - 4*drink})`}>
        <circle r="120" fill={body} stroke={ink} strokeWidth="4" />
        <path d="M-67 -98Q41 -160 107 -50" stroke="#fbe0ae" opacity=".74" strokeWidth="3" fill="none" />
        {[0, 78].map((x, i) => (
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
            transform={`translate(${-15 - 14 * tear} ${43 + 68 * tear * tear}) scale(${Math.min(1, tear * 7, (1 - tear) * 9)})`}
          >
            <path d="M0 -15Q-19 10 0 12Q18 10 0 -15" fill="#96dcfc" stroke="#d8f6ff" strokeWidth="2" />
            <circle cx="-3" cy="3" r="3" fill="white" />
          </g>
        )}
      </g>
      {!left && <g transform={`translate(${mugX} ${mugY-54}) rotate(${angle} -30 0)`} stroke="#372c21" strokeWidth="3">
        <path d="M-23 11Q-68 0 -49 31Q-39 44 -24 38" stroke="#ead9b9" strokeWidth="8" fill="none"/>
        <path d="M-30 0H30L26 45Q23 54 0 54Q-24 54 -26 45Z" fill="#ead9b9"/>
        <ellipse rx="30" ry="6" fill="#9c896f"/>
        <path d="M19 10L17 42" stroke="#fff8de" strokeWidth="5"/>
      </g>}
      <path d={forearm} fill="none" stroke={ink} strokeWidth="28"/>
      <path d={forearm} fill="none" stroke={tone} strokeWidth="17"/>
      <g transform={`translate(${handX} ${handY}) rotate(${left ? -12-lift*.25 : 70})`}>
        <path d={left ? 'M-10 -10Q-17 -39 -5 -35L9 -15Q46 -24 41 -9Q29 16 2 15L-11 12Z' : 'M-14 -9Q-5 -24 14 -11Q24 8 5 15Q-17 18 -14 -9'} fill={body} stroke={ink} strokeWidth="4"/>
      </g>
      {phone>0 && <g transform={`translate(${handX+9} ${handY-6}) rotate(-18) scale(${phone})`}>
        <rect x="-20" y="-70" width="41" height="80" rx="7" stroke="#deb978" strokeWidth="3" fill="#131e2b"/>
        <path d="M-12 -54H12M-12 -43H9M-12 -32H5" stroke="#94deea" strokeWidth="5"/>
      </g>}
    </g>
  );
}
